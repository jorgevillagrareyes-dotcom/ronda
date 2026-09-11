from __future__ import annotations

import json
import logging
import mimetypes
import secrets
import sqlite3
import time
from collections import defaultdict, deque
from contextlib import suppress
from datetime import datetime, timezone
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import parse_qs, urlparse

from .audit import append_audit_event
from .bootstrap import bootstrap_individual_pilot_in_connection
from .clinical import (
    confirm_encounter,
    confirm_panel_draft,
    confirm_text_extraction_draft,
    correct_encounter,
    correct_lab_result,
    create_analyte,
    create_device,
    create_device_type,
    create_encounter,
    create_lab_result,
    create_panel_draft,
    create_text_extraction_draft,
    get_clinical_bundle,
    get_encounter_history,
    get_lab_result_history,
    list_analytes,
    list_panel_templates,
    save_analyte_unit_preferences,
    save_encounter_draft,
    save_panel_draft,
    transition_lab_result,
    update_device,
)
from .composition import (
    PossibleTreatmentDuplicateError,
    compose_evolution_draft,
    copy_evolution,
    correct_evolution,
    correct_imaging_record,
    create_antimicrobial_course,
    create_hospital_treatment,
    create_imaging_record,
    create_medication_reconciliation,
    discard_evolution_edit_buffer,
    discard_imaging_capture_draft,
    get_composition_bundle,
    get_evolution_history,
    get_hospital_treatment_history,
    get_imaging_history,
    get_medication_reconciliation_history,
    refresh_unedited_evolution_drafts,
    register_evolution_internal,
    resume_hospital_treatment,
    save_evolution_draft,
    save_evolution_edit_buffer,
    save_imaging_capture_draft,
    suspend_hospital_treatment,
    transition_imaging_record,
    update_antimicrobial_course,
    update_hospital_treatment,
    update_medication_reconciliation,
)
from .config import AppConfig
from .contingency import (
    complete_visit_preparation,
    get_contingency_bundle,
    record_round_sheet_export,
    render_round_sheet,
    start_visit_preparation,
)
from .continuity import get_continuity_bundle, handoff_episode, mark_episode_reviewed
from .database import Database
from .evidence import evaluate_episode, get_evidence_bundle, set_library_enabled
from .indications import (
    apply_indication_template,
    create_indication_template,
    delete_indication_template,
    get_indication_sheet,
    list_indication_revisions,
    list_indication_templates,
    save_indication_entry,
    update_indication_template,
)
from .management import (
    add_task_dependency,
    create_consultation,
    create_objective,
    create_plan_entry,
    create_problem,
    create_task,
    get_management_bundle,
    get_task_history,
    list_tasks,
    transition_consultation,
    transition_objective,
    transition_problem,
    transition_task,
    update_objective,
    update_plan_entry,
    update_problem,
    update_task,
)
from .perioperative import (
    create_perioperative_record,
    get_perioperative_bundle,
    get_perioperative_history,
    update_perioperative_record,
)
from .repository import (
    ConflictError,
    create_episode,
    get_episode,
    get_episode_history,
    list_activity,
    list_episodes,
    transition_episode,
    update_episode,
    update_priority,
    utc_iso,
)
from .security import (
    SESSION_COOKIE,
    clear_failed_logins,
    create_session,
    hash_password,
    login_lockout_remaining,
    register_failed_login,
    resolve_session,
    token_digest,
    verify_password,
)
from .transfer import import_episode

LOGGER = logging.getLogger("wardos")
MAX_JSON_BYTES = 128 * 1024


class LoginLimiter:
    def __init__(self, attempts: int = 5, window_seconds: int = 300):
        self.attempts = attempts
        self.window_seconds = window_seconds
        self._events: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        bucket = self._events[key]
        while bucket and now - bucket[0] > self.window_seconds:
            bucket.popleft()
        if len(bucket) >= self.attempts:
            return False
        bucket.append(now)
        return True

    def clear(self, key: str) -> None:
        self._events.pop(key, None)


class RondaApplication:
    def __init__(self, config: AppConfig):
        self.config = config
        self.database = Database(config.database_path)
        self.database.migrate(config.migrations_dir)
        self.login_limiter = LoginLimiter()
        self.dummy_password_hash = hash_password("wardos-dummy-password")

    def handler_class(self) -> type["RondaRequestHandler"]:
        application = self

        class BoundHandler(RondaRequestHandler):
            app = application

        return BoundHandler


class RondaRequestHandler(BaseHTTPRequestHandler):
    app: RondaApplication
    server_version = "Ronda-0.9"
    sys_version = ""

    def do_GET(self) -> None:
        self.request_id = secrets.token_hex(8)
        try:
            self._route_get()
        except Exception as error:
            self._handle_unexpected(error)

    def do_POST(self) -> None:
        self.request_id = secrets.token_hex(8)
        try:
            self._route_mutation("POST")
        except Exception as error:
            self._handle_unexpected(error)

    def do_PATCH(self) -> None:
        self.request_id = secrets.token_hex(8)
        try:
            self._route_mutation("PATCH")
        except Exception as error:
            self._handle_unexpected(error)

    def do_PUT(self) -> None:
        self.request_id = secrets.token_hex(8)
        try:
            self._route_mutation("PUT")
        except Exception as error:
            self._handle_unexpected(error)

    def do_DELETE(self) -> None:
        self.request_id = secrets.token_hex(8)
        try:
            self._route_mutation("DELETE")
        except Exception as error:
            self._handle_unexpected(error)

    # El nombre del parámetro lo fija BaseHTTPRequestHandler; se conserva para no romper
    # la firma, con noqa porque tapa un builtin de Python.
    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        LOGGER.info(
            "%s %s %s",
            getattr(self, "request_id", "no-request-id"),
            self.client_address[0],
            format % args,
        )

    @property
    def parsed_path(self):
        return urlparse(self.path)

    def _route_get(self) -> None:
        path = self.parsed_path.path
        if path == "/api/health":
            self._json(
                HTTPStatus.OK,
                {
                    "status": "ok",
                    "version": "0.9.0",
                    "dataPolicy": "synthetic-only",
                    "time": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                },
            )
            return
        if path == "/api/setup-status":
            with self.app.database.connect() as connection:
                user_count = connection.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            self._json(HTTPStatus.OK, {"setupRequired": user_count == 0, "localPilotAccess": self._local_pilot_available()})
            return
        if path == "/api/session":
            principal = self._principal(optional=True)
            if not principal:
                self._json(HTTPStatus.OK, {"authenticated": False})
                return
            self._json(
                HTTPStatus.OK,
                {
                    "authenticated": True,
                    "localPilotAccess": self._local_pilot_available() and principal.user_id == self.app.config.local_pilot_user_id,
                    "csrfToken": principal.csrf_token,
                    "user": {
                        "id": principal.user_id,
                        "email": principal.email,
                        "displayName": principal.display_name,
                    },
                    "team": {"id": principal.team_id, "name": principal.team_name},
                    "capabilities": sorted(principal.capabilities),
                    "dataPolicy": "synthetic-only",
                },
            )
            return
        if path == "/api/episodes":
            principal = self._principal()
            self._require_capability(principal, "episode:read")
            query = parse_qs(self.parsed_path.query, keep_blank_values=False)
            with self.app.database.connect() as connection:
                episodes = list_episodes(
                    connection,
                    principal,
                    query=query.get("q", [None])[0],
                    status=query.get("status", [None])[0],
                    care_pathway=query.get("carePathway", [None])[0],
                    priority=query.get("priority", [None])[0],
                    sort=query.get("sort", [None])[0],
                )
            self._json(HTTPStatus.OK, {"items": episodes})
            return
        if path == "/api/tasks":
            principal = self._principal()
            self._require_capability(principal, "management:read")
            query = parse_qs(self.parsed_path.query, keep_blank_values=False)
            with self.app.database.connect() as connection:
                result = list_tasks(
                    connection,
                    principal,
                    view=query.get("view", [None])[0],
                    episode_id=query.get("episodeId", [None])[0],
                )
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/tasks/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "management:read")
            task_id = path.removeprefix("/api/tasks/").removesuffix("/history")
            with self.app.database.connect() as connection:
                history = get_task_history(connection, principal, task_id)
            self._json(HTTPStatus.OK, history)
            return
        if self._route_params(path, "/api/episodes/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "episode:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/history")
            with self.app.database.connect() as connection:
                history = get_episode_history(connection, principal, episode_id)
            self._json(HTTPStatus.OK, history)
            return
        if self._route_params(path, "/api/episodes/{id}/management"):
            principal = self._principal()
            self._require_capability(principal, "management:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/management")
            with self.app.database.connect() as connection:
                result = get_management_bundle(connection, principal, episode_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/episodes/{id}/clinical"):
            principal = self._principal()
            self._require_capability(principal, "clinical:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/clinical")
            with self.app.database.connect() as connection:
                result = get_clinical_bundle(connection, principal, episode_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/encounters/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "clinical:read")
            encounter_id = path.removeprefix("/api/encounters/").removesuffix("/history")
            with self.app.database.connect() as connection:
                result = get_encounter_history(connection, principal, encounter_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/lab-results/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "clinical:read")
            lab_id = path.removeprefix("/api/lab-results/").removesuffix("/history")
            with self.app.database.connect() as connection:
                result = get_lab_result_history(connection, principal, lab_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/imaging/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "composition:read")
            imaging_id = path.removeprefix("/api/imaging/").removesuffix("/history")
            with self.app.database.connect() as connection:
                result = get_imaging_history(connection, principal, imaging_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/perioperative/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "perioperative:read")
            record_id = path.removeprefix("/api/perioperative/").removesuffix("/history")
            with self.app.database.connect() as connection:
                result = get_perioperative_history(connection, principal, record_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/hospital-treatments/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "composition:read")
            treatment_id = path.removeprefix("/api/hospital-treatments/").removesuffix("/history")
            with self.app.database.connect() as connection:
                result = get_hospital_treatment_history(connection, principal, treatment_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/medication-reconciliations/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "composition:read")
            reconciliation_id = path.removeprefix("/api/medication-reconciliations/").removesuffix("/history")
            with self.app.database.connect() as connection:
                result = get_medication_reconciliation_history(
                    connection, principal, reconciliation_id
                )
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/episodes/{id}/perioperative"):
            principal = self._principal()
            self._require_capability(principal, "perioperative:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/perioperative")
            with self.app.database.connect() as connection:
                result = get_perioperative_bundle(connection, principal, episode_id)
            if result is None:
                self._json_error(HTTPStatus.NOT_FOUND, "Episodio no encontrado")
                return
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/episodes/{id}/export"):
            # Traspaso: al terminar la rotación, llevarse un paciente completo en un archivo
            # que otra instancia de Ronda pueda leer. Es un volcado de lo registrado, no un
            # resumen: nada se interpreta ni se omite por criterio del sistema.
            principal = self._principal()
            self._require_capability(principal, "composition:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/export")
            with self.app.database.connect() as connection:
                episode = get_episode(connection, principal, episode_id)
                if not episode:
                    self._json_error(HTTPStatus.NOT_FOUND, "Episodio no encontrado")
                    return
                bundle = {
                    "schemaVersion": "ronda-export-1",
                    "exportedAt": utc_iso(),
                    "application": "Ronda 0.9",
                    "dataPolicy": "Solo pacientes ficticios",
                    "episode": episode,
                    "management": get_management_bundle(connection, principal, episode_id),
                    "clinical": get_clinical_bundle(connection, principal, episode_id),
                    "composition": get_composition_bundle(connection, principal, episode_id),
                    "indications": get_indication_sheet(connection, principal, episode_id),
                    "perioperative": get_perioperative_bundle(connection, principal, episode_id),
                }
            with self.app.database.transaction() as connection:
                append_audit_event(
                    connection, actor_user_id=principal.user_id, team_id=principal.team_id,
                    action="EPISODE_EXPORTED", entity_type="HospitalEpisode", entity_id=episode_id,
                    request_id=self.request_id, after={"schemaVersion": "ronda-export-1"},
                    metadata={"containsClinicalContent": True},
                )
            self._json(HTTPStatus.OK, bundle)
            return
        if path == "/api/indication-templates":
            principal = self._principal()
            self._require_capability(principal, "composition:read")
            with self.app.database.connect() as connection:
                self._json(HTTPStatus.OK, list_indication_templates(connection, principal))
            return
        if self._route_params(path, "/api/indications/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "composition:read")
            entry_id = path.removeprefix("/api/indications/").removesuffix("/history")
            with self.app.database.connect() as connection:
                items = list_indication_revisions(connection, principal, entry_id)
            self._json(HTTPStatus.OK, {"items": items})
            return
        if self._route_params(path, "/api/episodes/{id}/indications"):
            principal = self._principal()
            self._require_capability(principal, "composition:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/indications")
            with self.app.database.connect() as connection:
                result = get_indication_sheet(connection, principal, episode_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/episodes/{id}/composition"):
            principal = self._principal()
            self._require_capability(principal, "composition:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/composition")
            with self.app.database.connect() as connection:
                result = get_composition_bundle(connection, principal, episode_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/episodes/{id}/continuity"):
            principal = self._principal()
            self._require_capability(principal, "continuity:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/continuity")
            with self.app.database.connect() as connection:
                result = get_continuity_bundle(connection, principal, episode_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/episodes/{id}/contingency"):
            principal = self._principal()
            self._require_capability(principal, "contingency:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/contingency")
            with self.app.database.connect() as connection:
                result = get_contingency_bundle(connection, principal, episode_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/episodes/{id}/evidence"):
            principal = self._principal()
            self._require_capability(principal, "evidence:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/evidence")
            with self.app.database.connect() as connection:
                result = get_evidence_bundle(connection, principal, episode_id)
            self._json(HTTPStatus.OK, result)
            return
        if self._route_params(path, "/api/episodes/{id}/round-sheet"):
            principal = self._principal()
            self._require_capability(principal, "contingency:read")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/round-sheet")
            with self.app.database.connect() as connection:
                document = render_round_sheet(connection, principal, episode_id, version="0.9.0")
            self._html(HTTPStatus.OK, document)
            return
        if path == "/api/round-sheet":
            principal = self._principal()
            self._require_capability(principal, "contingency:read")
            with self.app.database.connect() as connection:
                document = render_round_sheet(connection, principal, version="0.9.0")
            self._html(HTTPStatus.OK, document)
            return
        if self._route_params(path, "/api/evolutions/{id}/history"):
            principal = self._principal()
            self._require_capability(principal, "composition:read")
            draft_id = path.removeprefix("/api/evolutions/").removesuffix("/history")
            with self.app.database.connect() as connection:
                result = get_evolution_history(connection, principal, draft_id)
            self._json(HTTPStatus.OK, result)
            return
        # Va al final de la cadena a propósito: es el episodio a secas, después de que
        # todas sus rutas con sufijo tuvieron su oportunidad.
        if (parametros := self._route_params(path, "/api/episodes/{id}")) is not None:
            principal = self._principal()
            self._require_capability(principal, "episode:read")
            episode_id = parametros["id"]
            with self.app.database.connect() as connection:
                episode = get_episode(connection, principal, episode_id)
            if not episode:
                self._json_error(HTTPStatus.NOT_FOUND, "Episodio no encontrado")
                return
            self._json(HTTPStatus.OK, {"item": episode})
            return
        if path == "/api/activity":
            principal = self._principal()
            self._require_capability(principal, "audit:read:team")
            with self.app.database.connect() as connection:
                events = list_activity(connection, principal)
            self._json(HTTPStatus.OK, {"items": events})
            return
        if path == "/api/lab-settings":
            principal = self._principal()
            self._require_capability(principal, "clinical:read")
            with self.app.database.connect() as connection:
                self._json(HTTPStatus.OK, {
                    "analytes": list_analytes(connection, principal),
                    "panelTemplates": list_panel_templates(connection, principal),
                })
            return
        self._serve_static(path)

    def _route_mutation(self, method: str) -> None:
        path = self.parsed_path.path
        self._validate_origin()

        if method == "POST" and path == "/api/session":
            self._login()
            return
        if method == "POST" and path == "/api/setup":
            self._setup_individual_pilot()
            return

        principal = self._principal()
        self._require_csrf(principal.csrf_token)

        if method == "DELETE" and path == "/api/session":
            self._logout(principal.user_id, principal.team_id)
            return
        if method == "POST" and path == "/api/episodes":
            self._require_capability(principal, "episode:create")
            payload = self._read_json()
            with self.app.database.transaction() as connection:
                item = create_episode(connection, principal, payload, self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/episodes/{id}"):
            self._require_capability(principal, "episode:update")
            episode_id = path.removeprefix("/api/episodes/")
            payload = self._read_json()
            with self.app.database.transaction() as connection:
                item = update_episode(
                    connection, principal, episode_id, payload, self.request_id
                )
                if payload.get("activateAfterSave") is True and item["status"] == "DRAFT":
                    item = transition_episode(
                        connection,
                        principal,
                        episode_id,
                        {
                            "expectedVersion": item["version"],
                            "targetStatus": "ACTIVE",
                            "reason": "Ingreso guardado; seguimiento iniciado por el usuario",
                        },
                        self.request_id + ":activate",
                    )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and (parametros := self._route_params(path, "/api/episodes/{id}/transitions")):
            self._require_capability(principal, "episode:update")
            episode_id = parametros["id"]
            payload = self._read_json()
            with self.app.database.transaction() as connection:
                item = transition_episode(
                    connection, principal, episode_id, payload, self.request_id
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "PATCH" and (parametros := self._route_params(path, "/api/episodes/{id}/priority")):
            self._require_capability(principal, "priority:update:self")
            episode_id = parametros["id"]
            payload = self._read_json()
            with self.app.database.transaction() as connection:
                item = update_priority(
                    connection, principal, episode_id, payload, self.request_id
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/problems"):
            self._require_capability(principal, "problem:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/problems")
            with self.app.database.transaction() as connection:
                item = create_problem(connection, principal, episode_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, episode_id, self.request_id,
                    reason="SOAP actualizado tras registrar un problema clínico",
                )
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/problems/{id}"):
            self._require_capability(principal, "problem:write")
            problem_id = path.removeprefix("/api/problems/")
            with self.app.database.transaction() as connection:
                item = update_problem(connection, principal, problem_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras corregir un problema clínico",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/problems/{id}/transitions"):
            self._require_capability(principal, "problem:write")
            problem_id = path.removeprefix("/api/problems/").removesuffix("/transitions")
            with self.app.database.transaction() as connection:
                item = transition_problem(connection, principal, problem_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras cambiar un problema clínico",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/objectives"):
            self._require_capability(principal, "objective:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/objectives")
            with self.app.database.transaction() as connection:
                item = create_objective(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/objectives/{id}"):
            self._require_capability(principal, "objective:write")
            objective_id = path.removeprefix("/api/objectives/")
            with self.app.database.transaction() as connection:
                item = update_objective(connection, principal, objective_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/objectives/{id}/transitions"):
            self._require_capability(principal, "objective:write")
            objective_id = path.removeprefix("/api/objectives/").removesuffix("/transitions")
            with self.app.database.transaction() as connection:
                item = transition_objective(connection, principal, objective_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and path == "/api/episodes/import":
            # Importar crea un paciente nuevo: nunca sobrescribe ni fusiona. Adivinar que
            # dos archivos son «el mismo paciente» es una decisión clínica, no de sistema.
            self._require_capability(principal, "episode:create")
            with self.app.database.transaction() as connection:
                resultado = import_episode(connection, principal, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, resultado)
            return
        if method == "PATCH" and path == "/api/profile":
            # El nombre visible queda como autor en cada registro y en la hoja impresa, así
            # que cambiarlo es un cambio material y se audita como cualquier otro.
            payload = self._read_json()
            name = str(payload.get("displayName") or "").strip()
            if not 2 <= len(name) <= 100:
                self._json_error(HTTPStatus.BAD_REQUEST, "El nombre visible debe tener entre 2 y 100 caracteres")
                return
            with self.app.database.transaction() as connection:
                before = connection.execute(
                    "SELECT display_name FROM users WHERE id = ?", (principal.user_id,)
                ).fetchone()
                connection.execute(
                    "UPDATE users SET display_name = ? WHERE id = ?", (name, principal.user_id)
                )
                append_audit_event(
                    connection, actor_user_id=principal.user_id, team_id=principal.team_id,
                    action="PROFILE_UPDATED", entity_type="User", entity_id=principal.user_id,
                    request_id=self.request_id,
                    before={"displayName": before["display_name"]}, after={"displayName": name},
                    metadata={"containsClinicalContent": False},
                )
            self._json(HTTPStatus.OK, {"item": {"displayName": name}})
            return
        # Indicaciones tipo por patología: material del equipo, junto a los algoritmos.
        # Escribirlas es decidir qué se indica habitualmente, así que pide la misma
        # capacidad que indicar; aplicarlas a un paciente, también.
        if method == "POST" and path == "/api/indication-templates":
            self._require_capability(principal, "treatment:write")
            with self.app.database.transaction() as connection:
                item = create_indication_template(connection, principal, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PUT" and self._route_params(path, "/api/indication-templates/{id}"):
            self._require_capability(principal, "treatment:write")
            template_id = self._route_params(path, "/api/indication-templates/{id}")["id"]
            with self.app.database.transaction() as connection:
                item = update_indication_template(connection, principal, template_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "DELETE" and self._route_params(path, "/api/indication-templates/{id}"):
            self._require_capability(principal, "treatment:write")
            template_id = self._route_params(path, "/api/indication-templates/{id}")["id"]
            with self.app.database.transaction() as connection:
                item = delete_indication_template(connection, principal, template_id, self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/indications/apply-template"):
            self._require_capability(principal, "treatment:write")
            episode_id = self._route_params(path, "/api/episodes/{id}/indications/apply-template")["id"]
            with self.app.database.transaction() as connection:
                item = apply_indication_template(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "PUT" and self._route_params(path, "/api/episodes/{id}/indications"):
            # Escribir indicaciones es indicar tratamiento: la misma capacidad, no una nueva.
            self._require_capability(principal, "treatment:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/indications")
            with self.app.database.transaction() as connection:
                item = save_indication_entry(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/plans"):
            self._require_capability(principal, "plan:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/plans")
            with self.app.database.transaction() as connection:
                item = create_plan_entry(connection, principal, episode_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, episode_id, self.request_id,
                    reason="SOAP actualizado tras registrar el plan del profesional",
                )
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/plans/{id}"):
            self._require_capability(principal, "plan:write")
            plan_id = path.removeprefix("/api/plans/")
            with self.app.database.transaction() as connection:
                item = update_plan_entry(connection, principal, plan_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras corregir el plan del profesional",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/tasks"):
            self._require_capability(principal, "task:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/tasks")
            with self.app.database.transaction() as connection:
                payload = self._read_json()
                item = create_task(connection, principal, episode_id, payload, self.request_id)
                if payload.get("startPending") is True:
                    item = transition_task(
                        connection,
                        principal,
                        item["id"],
                        {
                            "expectedVersion": item["version"],
                            "targetStatus": "PENDING",
                            "reason": "Pendiente registrado por el usuario",
                        },
                        self.request_id + ":pending",
                    )
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/tasks/{id}"):
            self._require_capability(principal, "task:write")
            task_id = path.removeprefix("/api/tasks/")
            with self.app.database.transaction() as connection:
                item = update_task(connection, principal, task_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/tasks/{id}/transitions"):
            self._require_capability(principal, "task:write")
            task_id = path.removeprefix("/api/tasks/").removesuffix("/transitions")
            with self.app.database.transaction() as connection:
                item = transition_task(connection, principal, task_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/tasks/{id}/dependencies"):
            self._require_capability(principal, "task:write")
            task_id = path.removeprefix("/api/tasks/").removesuffix("/dependencies")
            with self.app.database.transaction() as connection:
                item = add_task_dependency(connection, principal, task_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/consultations"):
            self._require_capability(principal, "consultation:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/consultations")
            with self.app.database.transaction() as connection:
                item = create_consultation(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/consultations/{id}/transitions"):
            self._require_capability(principal, "consultation:write")
            task_id = path.removeprefix("/api/consultations/").removesuffix("/transitions")
            with self.app.database.transaction() as connection:
                item = transition_consultation(connection, principal, task_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/encounters"):
            self._require_capability(principal, "encounter:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/encounters")
            with self.app.database.transaction() as connection:
                item = create_encounter(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/encounters/{id}"):
            self._require_capability(principal, "encounter:write")
            encounter_id = path.removeprefix("/api/encounters/")
            with self.app.database.transaction() as connection:
                item = save_encounter_draft(connection, principal, encounter_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/encounters/{id}/confirm"):
            self._require_capability(principal, "encounter:write")
            encounter_id = path.removeprefix("/api/encounters/").removesuffix("/confirm")
            payload = self._read_json()
            with self.app.database.transaction() as connection:
                if isinstance(payload.get("components"), dict):
                    item = save_encounter_draft(
                        connection,
                        principal,
                        encounter_id,
                        payload,
                        self.request_id + ":save",
                    )
                    payload = {"expectedVersion": item["version"]}
                item = confirm_encounter(connection, principal, encounter_id, payload, self.request_id)
                evolution_draft = None
                if "evolution:write" in principal.capabilities:
                    evolution_draft = compose_evolution_draft(
                        connection,
                        principal,
                        item["episode_id"],
                        {"encounterId": item["id"], "format": "COMPLETE"},
                        self.request_id,
                    )
            self._json(HTTPStatus.OK, {"item": item, "evolutionDraft": evolution_draft})
            return
        if method == "POST" and self._route_params(path, "/api/encounters/{id}/correct"):
            self._require_capability(principal, "encounter:write")
            encounter_id = path.removeprefix("/api/encounters/").removesuffix("/correct")
            with self.app.database.transaction() as connection:
                item = correct_encounter(connection, principal, encounter_id, self._read_json(), self.request_id)
                evolution_draft = None
                if "evolution:write" in principal.capabilities:
                    evolution_draft = compose_evolution_draft(
                        connection,
                        principal,
                        item["episode_id"],
                        {"encounterId": item["id"], "format": "COMPLETE"},
                        self.request_id,
                    )
            self._json(HTTPStatus.OK, {"item": item, "evolutionDraft": evolution_draft})
            return
        if method == "POST" and path == "/api/device-types":
            self._require_capability(principal, "encounter:write")
            with self.app.database.transaction() as connection:
                item = create_device_type(connection, principal, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/devices"):
            self._require_capability(principal, "encounter:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/devices")
            with self.app.database.transaction() as connection:
                item = create_device(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/devices/{id}"):
            self._require_capability(principal, "encounter:write")
            device_id = path.removeprefix("/api/devices/")
            with self.app.database.transaction() as connection:
                item = update_device(connection, principal, device_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and path == "/api/analytes":
            self._require_capability(principal, "lab:write")
            with self.app.database.transaction() as connection:
                item = create_analyte(connection, principal, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PUT" and path == "/api/analyte-unit-preferences":
            self._require_capability(principal, "lab:write")
            with self.app.database.transaction() as connection:
                items = save_analyte_unit_preferences(
                    connection, principal, self._read_json(), self.request_id
                )
            self._json(HTTPStatus.OK, {"items": items})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/lab-results"):
            self._require_capability(principal, "lab:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/lab-results")
            with self.app.database.transaction() as connection:
                item = create_lab_result(connection, principal, episode_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, episode_id, self.request_id,
                    reason="SOAP actualizado tras registrar laboratorio",
                )
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/lab-results/{id}"):
            self._require_capability(principal, "lab:write")
            lab_id = path.removeprefix("/api/lab-results/")
            with self.app.database.transaction() as connection:
                item = correct_lab_result(connection, principal, lab_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras corregir laboratorio",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/lab-results/{id}/transitions"):
            self._require_capability(principal, "lab:write")
            lab_id = path.removeprefix("/api/lab-results/").removesuffix("/transitions")
            with self.app.database.transaction() as connection:
                item = transition_lab_result(connection, principal, lab_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras cambiar el estado de laboratorio",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/lab-panel-drafts"):
            self._require_capability(principal, "lab:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/lab-panel-drafts")
            with self.app.database.transaction() as connection:
                item = create_panel_draft(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/lab-panel-drafts/{id}"):
            self._require_capability(principal, "lab:write")
            draft_id = path.removeprefix("/api/lab-panel-drafts/")
            with self.app.database.transaction() as connection:
                item = save_panel_draft(connection, principal, draft_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/lab-panel-drafts/{id}/confirm"):
            self._require_capability(principal, "lab:write")
            draft_id = path.removeprefix("/api/lab-panel-drafts/").removesuffix("/confirm")
            with self.app.database.transaction() as connection:
                result = confirm_panel_draft(connection, principal, draft_id, self._read_json(), self.request_id)
                if result["results"]:
                    refresh_unedited_evolution_drafts(
                        connection, principal, result["results"][0]["episode_id"], self.request_id,
                        reason="SOAP actualizado tras confirmar un panel de laboratorio",
                    )
            self._json(HTTPStatus.OK, result)
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/lab-text-drafts"):
            self._require_capability(principal, "lab:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/lab-text-drafts")
            with self.app.database.transaction() as connection:
                item = create_text_extraction_draft(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/lab-text-drafts/{id}/confirm"):
            self._require_capability(principal, "lab:write")
            draft_id = path.removeprefix("/api/lab-text-drafts/").removesuffix("/confirm")
            with self.app.database.transaction() as connection:
                result = confirm_text_extraction_draft(connection, principal, draft_id, self._read_json(), self.request_id)
                if result["results"]:
                    refresh_unedited_evolution_drafts(
                        connection, principal, result["results"][0]["episode_id"], self.request_id,
                        reason="SOAP actualizado tras confirmar laboratorio desde texto",
                    )
            self._json(HTTPStatus.OK, result)
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/antimicrobials"):
            self._require_capability(principal, "treatment:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/antimicrobials")
            with self.app.database.transaction() as connection:
                item = create_antimicrobial_course(connection, principal, episode_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, episode_id, self.request_id,
                    reason="SOAP actualizado tras registrar un antimicrobiano",
                )
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/antimicrobials/{id}"):
            self._require_capability(principal, "treatment:write")
            course_id = path.removeprefix("/api/antimicrobials/")
            with self.app.database.transaction() as connection:
                item = update_antimicrobial_course(connection, principal, course_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras cambiar un antimicrobiano",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/hospital-treatments"):
            self._require_capability(principal, "treatment:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/hospital-treatments")
            with self.app.database.transaction() as connection:
                item = create_hospital_treatment(connection, principal, episode_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, episode_id, self.request_id,
                    reason="SOAP actualizado tras registrar tratamiento hospitalario",
                )
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/medication-reconciliations"):
            self._require_capability(principal, "treatment:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/medication-reconciliations")
            with self.app.database.transaction() as connection:
                item = create_medication_reconciliation(
                    connection, principal, episode_id, self._read_json(), self.request_id
                )
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/perioperative"):
            self._require_capability(principal, "perioperative:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/perioperative")
            with self.app.database.transaction() as connection:
                item = create_perioperative_record(
                    connection, principal, episode_id, self._read_json(), self.request_id
                )
                refresh_unedited_evolution_drafts(
                    connection, principal, episode_id, self.request_id,
                    reason="SOAP actualizado tras registrar información perioperatoria",
                )
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/perioperative/{id}"):
            self._require_capability(principal, "perioperative:write")
            record_id = path.removeprefix("/api/perioperative/")
            with self.app.database.transaction() as connection:
                item = update_perioperative_record(
                    connection, principal, record_id, self._read_json(), self.request_id
                )
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras cambiar información perioperatoria",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/hospital-treatments/{id}"):
            self._require_capability(principal, "treatment:write")
            treatment_id = path.removeprefix("/api/hospital-treatments/")
            with self.app.database.transaction() as connection:
                item = update_hospital_treatment(connection, principal, treatment_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras cambiar tratamiento hospitalario",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/hospital-treatments/{id}/suspend"):
            self._require_capability(principal, "treatment:write")
            treatment_id = path.removeprefix("/api/hospital-treatments/").removesuffix("/suspend")
            with self.app.database.transaction() as connection:
                item = suspend_hospital_treatment(
                    connection, principal, treatment_id, self._read_json(), self.request_id
                )
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras suspender temporalmente un tratamiento",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/hospital-treatments/{id}/resume"):
            self._require_capability(principal, "treatment:write")
            treatment_id = path.removeprefix("/api/hospital-treatments/").removesuffix("/resume")
            with self.app.database.transaction() as connection:
                item = resume_hospital_treatment(
                    connection, principal, treatment_id, self._read_json(), self.request_id
                )
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras reanudar un tratamiento",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/medication-reconciliations/{id}"):
            self._require_capability(principal, "treatment:write")
            reconciliation_id = path.removeprefix("/api/medication-reconciliations/")
            with self.app.database.transaction() as connection:
                item = update_medication_reconciliation(
                    connection, principal, reconciliation_id, self._read_json(), self.request_id
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/imaging"):
            self._require_capability(principal, "imaging:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/imaging")
            with self.app.database.transaction() as connection:
                item = create_imaging_record(connection, principal, episode_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, episode_id, self.request_id,
                    reason="SOAP actualizado tras registrar una imagen o procedimiento",
                )
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PUT" and self._route_params(path, "/api/episodes/{id}/imaging-draft"):
            self._require_capability(principal, "imaging:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/imaging-draft")
            with self.app.database.transaction() as connection:
                item = save_imaging_capture_draft(
                    connection, principal, episode_id, self._read_json()
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "DELETE" and self._route_params(path, "/api/episodes/{id}/imaging-draft"):
            self._require_capability(principal, "imaging:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/imaging-draft")
            with self.app.database.transaction() as connection:
                discard_imaging_capture_draft(connection, principal, episode_id)
            self._json(HTTPStatus.OK, {"discarded": True})
            return
        if method == "PATCH" and self._route_params(path, "/api/imaging/{id}"):
            self._require_capability(principal, "imaging:write")
            imaging_id = path.removeprefix("/api/imaging/")
            with self.app.database.transaction() as connection:
                item = correct_imaging_record(connection, principal, imaging_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras corregir una imagen o procedimiento",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/imaging/{id}/transitions"):
            self._require_capability(principal, "imaging:write")
            imaging_id = path.removeprefix("/api/imaging/").removesuffix("/transitions")
            with self.app.database.transaction() as connection:
                item = transition_imaging_record(connection, principal, imaging_id, self._read_json(), self.request_id)
                refresh_unedited_evolution_drafts(
                    connection, principal, item["episode_id"], self.request_id,
                    reason="SOAP actualizado tras cambiar una imagen o procedimiento",
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/evolutions/compose"):
            self._require_capability(principal, "evolution:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/evolutions/compose")
            with self.app.database.transaction() as connection:
                item = compose_evolution_draft(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and self._route_params(path, "/api/evolutions/{id}"):
            self._require_capability(principal, "evolution:write")
            draft_id = path.removeprefix("/api/evolutions/")
            with self.app.database.transaction() as connection:
                item = save_evolution_draft(connection, principal, draft_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "PUT" and self._route_params(path, "/api/evolutions/{id}/edit-buffer"):
            self._require_capability(principal, "evolution:write")
            draft_id = path.removeprefix("/api/evolutions/").removesuffix("/edit-buffer")
            with self.app.database.transaction() as connection:
                item = save_evolution_edit_buffer(
                    connection, principal, draft_id, self._read_json()
                )
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "DELETE" and self._route_params(path, "/api/evolutions/{id}/edit-buffer"):
            self._require_capability(principal, "evolution:write")
            draft_id = path.removeprefix("/api/evolutions/").removesuffix("/edit-buffer")
            with self.app.database.transaction() as connection:
                discard_evolution_edit_buffer(connection, principal, draft_id)
            self._json(HTTPStatus.OK, {"discarded": True})
            return
        if method == "POST" and self._route_params(path, "/api/evolutions/{id}/register"):
            self._require_capability(principal, "evolution:write")
            draft_id = path.removeprefix("/api/evolutions/").removesuffix("/register")
            with self.app.database.transaction() as connection:
                item = register_evolution_internal(connection, principal, draft_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/evolutions/{id}/copy"):
            self._require_capability(principal, "evolution:write")
            draft_id = path.removeprefix("/api/evolutions/").removesuffix("/copy")
            with self.app.database.transaction() as connection:
                result = copy_evolution(connection, principal, draft_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, result)
            return
        if method == "POST" and self._route_params(path, "/api/evolutions/{id}/correct"):
            self._require_capability(principal, "evolution:write")
            draft_id = path.removeprefix("/api/evolutions/").removesuffix("/correct")
            with self.app.database.transaction() as connection:
                item = correct_evolution(connection, principal, draft_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/review"):
            self._require_capability(principal, "continuity:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/review")
            with self.app.database.transaction() as connection:
                item = mark_episode_reviewed(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/handoffs"):
            self._require_capability(principal, "continuity:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/handoffs")
            with self.app.database.transaction() as connection:
                item = handoff_episode(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/visit-preparation/start"):
            self._require_capability(principal, "metrics:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/visit-preparation/start")
            with self.app.database.transaction() as connection:
                item = start_visit_preparation(connection, principal, episode_id, self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/visit-preparation/complete"):
            self._require_capability(principal, "metrics:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/visit-preparation/complete")
            with self.app.database.transaction() as connection:
                item = complete_visit_preparation(connection, principal, episode_id, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/round-sheet-exported"):
            self._require_capability(principal, "metrics:write")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/round-sheet-exported")
            with self.app.database.transaction() as connection:
                item = record_round_sheet_export(connection, principal, episode_id, self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "POST" and path == "/api/round-sheet-exported":
            self._require_capability(principal, "metrics:write")
            with self.app.database.transaction() as connection:
                item = record_round_sheet_export(connection, principal, None, self.request_id)
            self._json(HTTPStatus.CREATED, {"item": item})
            return
        if method == "PATCH" and path == "/api/evidence/settings":
            self._require_capability(principal, "evidence:configure")
            with self.app.database.transaction() as connection:
                item = set_library_enabled(connection, principal, self._read_json(), self.request_id)
            self._json(HTTPStatus.OK, {"item": item})
            return
        if method == "POST" and self._route_params(path, "/api/episodes/{id}/evidence/evaluate"):
            self._require_capability(principal, "evidence:evaluate")
            episode_id = path.removeprefix("/api/episodes/").removesuffix("/evidence/evaluate")
            with self.app.database.transaction() as connection:
                result = evaluate_episode(connection, principal, episode_id, self.request_id)
            self._json(HTTPStatus.OK, result)
            return
        self._json_error(HTTPStatus.NOT_FOUND, "Ruta no encontrada")

    def _setup_individual_pilot(self) -> None:
        if self.client_address[0] not in {"127.0.0.1", "::1"}:
            self._json_error(
                HTTPStatus.FORBIDDEN,
                "La configuración inicial solo puede realizarse desde este computador",
            )
            return
        payload = self._read_json()
        if payload.get("acknowledgeSynthetic") is not True:
            raise ValueError("Debes confirmar que el piloto utilizará solo pacientes ficticios")
        with self.app.database.transaction() as connection:
            if connection.execute("SELECT COUNT(*) FROM users").fetchone()[0] != 0:
                self._json_error(HTTPStatus.CONFLICT, "Ronda ya fue configurado")
                raise RequestHandled
            result = bootstrap_individual_pilot_in_connection(
                connection,
                email=str(payload.get("email", "")),
                display_name=str(payload.get("displayName", "")),
                password=str(payload.get("password", "")),
            )
            append_audit_event(
                connection,
                actor_user_id=result["user_id"],
                team_id=result["team_id"],
                action="PILOT_BOOTSTRAPPED",
                entity_type="CareTeam",
                entity_id=result["team_id"],
                request_id=self.request_id,
                metadata={"dataPolicy": "synthetic-only", "mode": "individual"},
            )
        self._json(
            HTTPStatus.CREATED,
            {"configured": True, "message": "Acceso creado. Ya puedes iniciar sesión."},
        )

    def _local_pilot_available(self) -> bool:
        return bool(
            self.app.config.local_pilot_user_id
            and self.app.config.host in {"127.0.0.1", "::1"}
            and self.client_address[0] in {"127.0.0.1", "::1"}
            and urlparse("http://" + self.headers.get("Host", "")).hostname in {"127.0.0.1", "::1"}
        )

    def _login(self) -> None:
        limiter_key = self.client_address[0]
        if not self.app.login_limiter.allow(limiter_key):
            self._json_error(
                HTTPStatus.TOO_MANY_REQUESTS,
                "Demasiados intentos. Espera cinco minutos antes de volver a intentar.",
            )
            return
        payload = self._read_json()
        email = str(payload.get("email", "")).strip().lower()
        password = str(payload.get("password", ""))
        local_pilot = payload.get("localPilot") is True
        if local_pilot and (not self._local_pilot_available() or not self.headers.get("Origin")):
            self._json_error(HTTPStatus.FORBIDDEN, "Acceso directo disponible solo en el piloto local autorizado")
            return
        with self.app.database.connect() as connection:
            if local_pilot:
                user = connection.execute(
                    """SELECT u.id, u.active FROM users u
                    WHERE u.id = ? AND EXISTS (
                      SELECT 1 FROM team_memberships tm JOIN care_teams ct ON ct.id=tm.team_id
                      JOIN organizations org ON org.id=ct.organization_id
                      WHERE tm.user_id=u.id AND tm.active=1 AND ct.active=1 AND org.synthetic_only=1
                    )""", (self.app.config.local_pilot_user_id,),
                ).fetchone()
            else:
                user = connection.execute(
                    "SELECT id, password_hash, active FROM users WHERE email = ? COLLATE NOCASE",
                    (email,),
                ).fetchone()
        # Bloqueo por intentos fallidos. Se comprueba antes de verificar la contraseña, y
        # el mensaje no distingue si el correo existe: decirlo sería un oráculo de usuarios.
        if not local_pilot:
            with self.app.database.connect() as connection:
                restante = login_lockout_remaining(connection, email)
            if restante:
                self._json_error(
                    HTTPStatus.TOO_MANY_REQUESTS,
                    f"Demasiados intentos fallidos. Vuelve a intentar en {restante} min.",
                )
                return

        valid = local_pilot or verify_password(
            password, user["password_hash"] if user else self.app.dummy_password_hash
        )
        if not user or not user["active"] or not valid:
            if not local_pilot:
                with self.app.database.transaction() as connection:
                    register_failed_login(connection, email)
            self._json_error(HTTPStatus.UNAUTHORIZED, "Correo o contraseña incorrectos")
            return

        with self.app.database.transaction() as connection:
            if not local_pilot:
                clear_failed_logins(connection, email)
            token, csrf_token, _expires_at = create_session(
                connection,
                user_id=user["id"],
                hours=self.app.config.session_hours,
                user_agent=self.headers.get("User-Agent"),
            )
            team = connection.execute(
                """
                SELECT ct.id, ct.name
                FROM team_memberships tm
                JOIN care_teams ct ON ct.id = tm.team_id
                WHERE tm.user_id = ? AND tm.active = 1 AND ct.active = 1
                ORDER BY tm.created_at LIMIT 1
                """,
                (user["id"],),
            ).fetchone()
            append_audit_event(
                connection,
                actor_user_id=user["id"],
                team_id=team["id"] if team else None,
                action="SESSION_STARTED",
                entity_type="Session",
                entity_id=None,
                request_id=self.request_id,
                metadata={"authentication": "local-synthetic-pilot" if local_pilot else "password"},
            )
        self.app.login_limiter.clear(limiter_key)
        cookie = self._session_cookie(token, max_age=self.app.config.session_hours * 3600)
        self._json(
            HTTPStatus.OK,
            {"authenticated": True, "csrfToken": csrf_token},
            extra_headers={"Set-Cookie": cookie},
        )

    def _logout(self, user_id: str, team_id: str) -> None:
        raw_token = self._raw_session_token()
        with self.app.database.transaction() as connection:
            if raw_token:
                connection.execute(
                    "UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL",
                    (
                        datetime.now(timezone.utc).isoformat(timespec="seconds"),
                        token_digest(raw_token),
                    ),
                )
            append_audit_event(
                connection,
                actor_user_id=user_id,
                team_id=team_id,
                action="SESSION_ENDED",
                entity_type="Session",
                entity_id=None,
                request_id=self.request_id,
            )
        self._json(
            HTTPStatus.OK,
            {"authenticated": False},
            extra_headers={"Set-Cookie": self._session_cookie("", max_age=0)},
        )

    def _read_json(self) -> dict[str, Any]:
        content_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip()
        if content_type != "application/json":
            raise ValueError("El contenido debe enviarse como application/json")
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError as exc:
            raise ValueError("Content-Length no válido") from exc
        if length <= 0 or length > MAX_JSON_BYTES:
            raise ValueError("El cuerpo debe contener JSON y no superar 128 KB")
        raw = self.rfile.read(length)
        self._body_consumed = True
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ValueError("El JSON no es válido") from exc
        if not isinstance(payload, dict):
            raise ValueError("El cuerpo JSON debe ser un objeto")
        return payload

    # Enrutado por forma, no por prefijo y sufijo sueltos.
    #
    # La cadena de `if` comparaba con `startswith` y `endswith` por separado, y eso deja
    # una puerta abierta: `/api/episodes/<id>/algo/indications` termina en «/indications» y
    # empieza por «/api/episodes/», así que entraba en una rama que no le tocaba. Hoy no
    # ocurre porque los identificadores son hexadecimales, pero es una trampa esperando a
    # la próxima ruta que alguien agregue.
    #
    # `_route_params` exige la forma completa: mismo número de segmentos y los literales en
    # su sitio. Devuelve los segmentos variables, o None si no corresponde.
    @staticmethod
    def _route_params(path: str, pattern: str) -> dict[str, str] | None:
        partes = path.strip("/").split("/")
        plantilla = pattern.strip("/").split("/")
        if len(partes) != len(plantilla):
            return None
        valores: dict[str, str] = {}
        for real, esperado in zip(partes, plantilla, strict=True):
            if esperado.startswith("{") and esperado.endswith("}"):
                if not real:
                    return None
                valores[esperado[1:-1]] = real
            elif real != esperado:
                return None
        return valores

    def _principal(self, optional: bool = False):
        # Cada petición del usuario cuenta como actividad y corre el reloj de inactividad.
        # Se escribe, así que va en transacción: una lectura no puede marcar la sesión.
        with self.app.database.transaction() as connection:
            principal = resolve_session(connection, self._raw_session_token(), touch=True)
        if not principal and not optional:
            self._json_error(
                HTTPStatus.UNAUTHORIZED,
                "Sesión no válida, expirada o cerrada por inactividad",
            )
            raise RequestHandled
        return principal

    def _raw_session_token(self) -> str | None:
        raw_cookie = self.headers.get("Cookie")
        if not raw_cookie:
            return None
        cookie = SimpleCookie()
        try:
            cookie.load(raw_cookie)
        except Exception:
            return None
        morsel = cookie.get(SESSION_COOKIE)
        return morsel.value if morsel else None

    def _require_csrf(self, expected: str) -> None:
        supplied = self.headers.get("X-CSRF-Token", "")
        if not secrets.compare_digest(supplied, expected):
            self._json_error(HTTPStatus.FORBIDDEN, "Token de seguridad ausente o inválido")
            raise RequestHandled

    def _require_capability(self, principal, capability: str) -> None:
        if capability not in principal.capabilities:
            self._json_error(
                HTTPStatus.FORBIDDEN,
                "Tu acceso no permite realizar esta acción en el equipo activo",
            )
            raise RequestHandled

    def _validate_origin(self) -> None:
        origin = self.headers.get("Origin")
        if not origin:
            return
        parsed = urlparse(origin)
        if parsed.netloc.lower() != self.headers.get("Host", "").lower():
            self._json_error(HTTPStatus.FORBIDDEN, "Origen de solicitud no permitido")
            raise RequestHandled

    def _session_cookie(self, token: str, *, max_age: int) -> str:
        parts = [
            f"{SESSION_COOKIE}={token}",
            "Path=/",
            "HttpOnly",
            "SameSite=Strict",
            f"Max-Age={max_age}",
        ]
        if self.app.config.cookie_secure:
            parts.append("Secure")
        return "; ".join(parts)

    def _serve_static(self, path: str) -> None:
        relative = "index.html" if path == "/" else path.lstrip("/")
        requested = (self.app.config.public_dir / relative).resolve()
        public = self.app.config.public_dir.resolve()
        if public not in requested.parents and requested != public:
            self._json_error(HTTPStatus.NOT_FOUND, "Recurso no encontrado")
            return
        if not requested.is_file():
            requested = public / "index.html"
        content = requested.read_bytes()
        mime = mimetypes.guess_type(requested.name)[0] or "application/octet-stream"
        self.send_response(HTTPStatus.OK)
        self._security_headers()
        self.send_header("Content-Type", f"{mime}; charset=utf-8" if mime.startswith("text/") or mime in {"application/javascript", "application/manifest+json"} else mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def _json(
        self,
        status: HTTPStatus,
        payload: dict[str, Any],
        *,
        extra_headers: dict[str, str] | None = None,
    ) -> None:
        body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode(
            "utf-8"
        )
        self.send_response(status)
        self._security_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        for key, value in (extra_headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def _drain_request_body(self) -> None:
        """Descarta el cuerpo que quedó sin leer antes de responder un error.

        Un rechazo temprano —origen no permitido, sesión ausente, CSRF— responde sin
        haber leído el cuerpo del POST. Cerrar el socket con datos pendientes hace que
        Windows envíe RST, y el cliente pierde la respuesta en lugar de recibir el 403.
        """
        if getattr(self, "_body_consumed", False):
            return
        self._body_consumed = True
        try:
            remaining = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return
        remaining = min(max(remaining, 0), MAX_JSON_BYTES)
        while remaining > 0:
            chunk = self.rfile.read(min(remaining, 65536))
            if not chunk:
                break
            remaining -= len(chunk)

    def _json_error(self, status: HTTPStatus, message: str) -> None:
        self._drain_request_body()
        self._json(
            status,
            {"error": {"message": message, "requestId": self.request_id}},
        )

    def _html(self, status: HTTPStatus, document: str) -> None:
        body = document.encode("utf-8")
        self.send_response(status)
        self._security_headers()
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _security_headers(self) -> None:
        self.send_header("X-Request-ID", self.request_id)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header(
            "Permissions-Policy",
            "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
        )
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self'; style-src 'self'; "
            "img-src 'self' data:; connect-src 'self'; manifest-src 'self'; "
            "worker-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
        )

    def _handle_unexpected(self, error: Exception) -> None:
        if isinstance(error, RequestHandled):
            return
        if isinstance(error, PossibleTreatmentDuplicateError):
            self._json(
                HTTPStatus.CONFLICT,
                {
                    "error": {
                        "code": "POSSIBLE_TREATMENT_DUPLICATE",
                        "message": str(error),
                        "requestId": self.request_id,
                    },
                    "possibleDuplicates": error.matches,
                },
            )
            return
        if isinstance(error, (ValueError, TypeError)):
            self._json_error(HTTPStatus.BAD_REQUEST, str(error))
            return
        if isinstance(error, LookupError):
            self._json_error(HTTPStatus.NOT_FOUND, str(error))
            return
        if isinstance(error, ConflictError):
            self._json_error(HTTPStatus.CONFLICT, self._conflict_message(str(error)))
            return
        if isinstance(error, sqlite3.IntegrityError):
            LOGGER.exception("%s database integrity error", self.request_id)
            self._json_error(
                HTTPStatus.CONFLICT,
                "La operación entra en conflicto con el estado actual",
            )
            return
        LOGGER.exception("%s unhandled error", self.request_id)
        # Si el cliente ya cerró, no hay a quién responderle: el error ya quedó en el
        # registro y no se convierte en una segunda excepción.
        with suppress(BrokenPipeError, ConnectionResetError):
            self._json_error(
                HTTPStatus.INTERNAL_SERVER_ERROR,
                "Ocurrió un error inesperado. No se guardaron cambios parciales.",
            )

    def _conflict_message(self, base_message: str) -> str:
        parts = [part for part in self.parsed_path.path.split("/") if part]
        candidates = [part for part in parts if part not in {
            "api", "episodes", "problems", "objectives", "plans", "tasks",
            "encounters", "lab-results", "evolutions", "imaging", "antimicrobials",
            "hospital-treatments", "medication-reconciliations", "suspend", "resume",
            "transitions", "confirm", "correct", "copy", "register", "review", "handoffs",
        }]
        if not candidates:
            return base_message
        placeholders = ",".join("?" for _ in candidates)
        try:
            with self.app.database.connect() as connection:
                row = connection.execute(
                    f"""
                    SELECT ae.action, ae.occurred_at, COALESCE(u.display_name, 'Sistema') AS actor_name
                    FROM audit_events ae LEFT JOIN users u ON u.id = ae.actor_user_id
                    WHERE ae.entity_id IN ({placeholders})
                       OR json_extract(ae.after_json, '$.episodeId') IN ({placeholders})
                       OR json_extract(ae.after_json, '$.episode_id') IN ({placeholders})
                    ORDER BY ae.occurred_at DESC, ae.rowid DESC LIMIT 1
                    """,
                    [*candidates, *candidates, *candidates],
                ).fetchone()
        except sqlite3.Error:
            row = None
        if not row:
            return base_message
        return (
            f"{base_message}. Último cambio conocido: {row['action']} por "
            f"{row['actor_name']} el {row['occurred_at']}"
        )


class RequestHandled(Exception):
    pass


class RondaHTTPServer(ThreadingHTTPServer):
    # A patient refresh requests eight modules concurrently. Leave room for
    # static assets and diagnostic reads instead of the stdlib's queue of five.
    request_queue_size = 32


def run_server(config: AppConfig) -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
    application = RondaApplication(config)
    server = RondaHTTPServer((config.host, config.port), application.handler_class())
    LOGGER.info(
        "Ronda 0.9.0 disponible en http://%s:%s — política: solo datos ficticios",
        config.host,
        config.port,
    )
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        LOGGER.info("Detención solicitada")
    finally:
        server.server_close()
