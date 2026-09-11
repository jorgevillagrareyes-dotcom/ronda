from __future__ import annotations

import json
import math
import secrets
import sqlite3
from datetime import date, datetime, timezone
from typing import Any

from .audit import append_audit_event
from .security import SessionPrincipal

PRIORITY_ORDER = {
    "HIGH": 0,
    "MEDIUM": 1,
    "LOW": 2,
    "UNSET": 3,
}
VALID_PRIORITIES = frozenset(PRIORITY_ORDER)
VALID_CENSUS_SORTS = frozenset({"PRIORITY", "NAME", "RECENT", "STAY"})
VALID_PATHWAYS = frozenset({"URGENT", "ELECTIVE"})
VALID_EPISODE_STATUSES = frozenset(
    {"DRAFT", "ACTIVE", "TRANSFER", "DISCHARGED", "CANCELLED"}
)
VALID_ABSENCE_STATES = frozenset(
    {"MISSING", "NOT_EVALUATED", "NOT_APPLICABLE", "UNKNOWN"}
)
ALLOWED_TRANSITIONS = {
    "DRAFT": frozenset({"ACTIVE", "CANCELLED"}),
    "ACTIVE": frozenset({"TRANSFER", "DISCHARGED", "CANCELLED"}),
    "TRANSFER": frozenset({"ACTIVE", "DISCHARGED", "CANCELLED"}),
    "DISCHARGED": frozenset(),
    "CANCELLED": frozenset(),
}
INTAKE_FIELDS = (
    ("display_alias", "Identificación ficticia"),
    ("age_years", "Edad ficticia"),
    ("care_pathway", "Tipo de ingreso"),
    ("admission_date", "Fecha de ingreso"),
    ("reason_for_admission", "Causa de hospitalización"),
    ("location", "Ubicación"),
    ("present_illness_history", "Historia de la enfermedad actual"),
    ("remote_history", "Antecedentes remotos"),
    ("allergies_with_reactions", "Alergias y reacciones"),
    ("regular_medications", "Medicamentos habituales"),
    ("social_functional_context", "Contexto social y funcional"),
    ("admission_vitals", "Signos vitales de ingreso"),
    ("admission_physical_exam", "Examen físico de ingreso"),
    ("admission_stability", "Estado hemodinámico, respiratorio y neurológico"),
)

ADMISSION_TEXT_FIELDS = (
    ("presentIllnessHistory", "present_illness_history", "La historia de la enfermedad actual", 12000),
    ("prehospitalManagement", "prehospital_management", "El manejo previo al ingreso", 8000),
    ("medicalHistory", "medical_history", "Los antecedentes médicos", 8000),
    ("surgicalHistory", "surgical_history", "Los antecedentes quirúrgicos", 8000),
    ("allergiesWithReactions", "allergies_with_reactions", "Las alergias y reacciones", 8000),
    ("regularMedications", "regular_medications", "Los medicamentos habituales", 8000),
    ("antithromboticTherapy", "antithrombotic_therapy", "La terapia antitrombótica", 4000),
    ("tobaccoHistory", "tobacco_history", "El antecedente de tabaco", 2000),
    ("alcoholHistory", "alcohol_history", "El antecedente de alcohol", 2000),
    ("substanceUseHistory", "substance_use_history", "El antecedente de otras sustancias", 2000),
    ("gyneObHistory", "gyne_ob_history", "Los antecedentes gineco-obstétricos", 4000),
    ("familyHistory", "family_history", "Los antecedentes familiares", 4000),
    ("livingSituation", "living_situation", "La situación habitacional", 2000),
    ("baselineFunction", "baseline_function", "La funcionalidad basal", 4000),
    ("supportNetwork", "support_network", "La red de apoyo", 2000),
    ("relevantImmunizations", "relevant_immunizations", "Las inmunizaciones relevantes", 4000),
    ("admissionOxygenSupport", "admission_oxygen_support", "El soporte de oxígeno de ingreso", 500),
    ("admissionPhysicalExam", "admission_physical_exam", "El examen físico de ingreso", 12000),
    ("admissionHemodynamicStatus", "admission_hemodynamic_status", "El estado hemodinámico de ingreso", 4000),
    ("admissionRespiratoryStatus", "admission_respiratory_status", "El estado respiratorio de ingreso", 4000),
    ("admissionNeurologicStatus", "admission_neurologic_status", "El estado neurológico de ingreso", 4000),
    # Nombre escrito por el profesional. No es una cuenta de Ronda ni cambia la
    # responsabilidad de seguimiento del equipo, que conserva su propio historial.
    ("attendingName", "attending_name", "El nombre del tratante", 200),
)
ADMISSION_DATE_FIELDS = (
    ("lastMenstrualPeriod", "last_menstrual_period", "La fecha de última menstruación"),
)
ADMISSION_DATETIME_FIELDS = (
    ("antithromboticLastDoseAt", "antithrombotic_last_dose_at", "La última dosis antitrombótica"),
)
ADMISSION_NUMBER_FIELDS = (
    ("admissionTemperatureC", "admission_temperature_c", "La temperatura", 0.0, 60.0, False),
    ("admissionHeartRateBpm", "admission_heart_rate_bpm", "La frecuencia cardíaca", 0, 350, True),
    ("admissionSystolicBp", "admission_systolic_bp", "La presión sistólica", 0, 350, True),
    ("admissionDiastolicBp", "admission_diastolic_bp", "La presión diastólica", 0, 250, True),
    ("admissionRespiratoryRate", "admission_respiratory_rate", "La frecuencia respiratoria", 0, 150, True),
    ("admissionOxygenSaturationPct", "admission_oxygen_saturation_pct", "La saturación de oxígeno", 0.0, 100.0, False),
)
ADMISSION_PROFILE_COLUMNS = tuple(
    item[1]
    for item in (
        *ADMISSION_TEXT_FIELDS,
        *ADMISSION_DATE_FIELDS,
        *ADMISSION_DATETIME_FIELDS,
        *ADMISSION_NUMBER_FIELDS,
    )
)


class ConflictError(Exception):
    """La versión esperada ya no coincide con el agregado persistido."""


class TransactionInvariantError(RuntimeError):
    """Una fila que se acaba de escribir no está al volver a leerla."""


def ensure_present(value: Any, what: str) -> Any:
    """Comprueba una invariante de la transacción, no una entrada del usuario.

    Se usa donde una fila se acaba de escribir y se relee para devolverla: si no está, la
    transacción se rompió y hay que fallar en el sitio, con el nombre de lo que faltaba.

    Antes esto era `assert`. Python descarta los `assert` al ejecutar con `-O`, así que en
    esa configuración el valor nulo seguía viaje y el error aparecía mucho más lejos, sin
    relación visible con su causa. En una aplicación clínica eso es inaceptable: si algo
    se rompió, el registro que devuelve tiene que ser imposible de confundir con uno bueno.
    """
    if value is None:
        raise TransactionInvariantError(f"{what} no está disponible dentro de su propia transacción")
    return value


def utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _new_id() -> str:
    return secrets.token_hex(16)


def _hospital_days(admission_date: str | None) -> int | None:
    if not admission_date:
        return None
    try:
        admitted = date.fromisoformat(admission_date)
    except ValueError:
        return None
    return max(1, (date.today() - admitted).days + 1)


def _admission_profile_view(episode: dict[str, Any]) -> dict[str, Any]:
    profile: dict[str, Any] = {}
    for api_key, column, *_ in (
        *ADMISSION_TEXT_FIELDS,
        *ADMISSION_DATE_FIELDS,
        *ADMISSION_DATETIME_FIELDS,
        *ADMISSION_NUMBER_FIELDS,
    ):
        profile[api_key] = episode.get(column)
    return profile


def _episode_view(row: sqlite3.Row) -> dict[str, Any]:
    item = dict(row)
    item["hospital_days"] = _hospital_days(item.get("admission_date"))
    item["admission_profile"] = _admission_profile_view(item)
    return item


def _parse_age(value: Any) -> int | None:
    age = None if value in {None, ""} else int(value)
    if age is not None and not 18 <= age <= 120:
        raise ValueError("El piloto adulto admite edades ficticias entre 18 y 120 años")
    return age


def _parse_pathway(value: Any) -> str | None:
    pathway = str(value).strip().upper() if value not in {None, ""} else None
    if pathway is not None and pathway not in VALID_PATHWAYS:
        raise ValueError("El tipo de ingreso no es válido")
    return pathway


def _parse_admission_date(value: Any) -> str | None:
    admission_date = str(value).strip() if value not in {None, ""} else None
    if admission_date:
        try:
            parsed = date.fromisoformat(admission_date)
        except ValueError as exc:
            raise ValueError("La fecha de ingreso no es válida") from exc
        if parsed > date.today():
            raise ValueError("La fecha de ingreso no puede estar en el futuro")
    return admission_date


def _parse_optional_text(value: Any, *, label: str, maximum: int) -> str | None:
    parsed = str(value).strip() if value not in {None, ""} else None
    if parsed and len(parsed) > maximum:
        raise ValueError(f"{label} no puede superar {maximum} caracteres")
    return parsed


def _parse_optional_date(value: Any, *, label: str) -> str | None:
    parsed = str(value).strip() if value not in {None, ""} else None
    if not parsed:
        return None
    try:
        date.fromisoformat(parsed)
    except ValueError as exc:
        raise ValueError(f"{label} no es válida") from exc
    return parsed


def _parse_optional_datetime(value: Any, *, label: str) -> str | None:
    parsed = str(value).strip() if value not in {None, ""} else None
    if not parsed:
        return None
    try:
        datetime.fromisoformat(parsed.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"{label} no es válida") from exc
    return parsed


def _parse_optional_number(
    value: Any,
    *,
    label: str,
    minimum: float,
    maximum: float,
    integer: bool,
) -> int | float | None:
    if value in {None, ""}:
        return None
    try:
        parsed = float(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{label} debe ser un número") from exc
    if not math.isfinite(parsed) or not minimum <= parsed <= maximum:
        raise ValueError(f"{label} está fuera del rango admitido")
    if integer:
        if not parsed.is_integer():
            raise ValueError(f"{label} debe ser un número entero")
        return int(parsed)
    return parsed


def _parse_admission_profile(
    payload: dict[str, Any], current: dict[str, Any] | None = None
) -> dict[str, Any]:
    current = current or {}
    parsed: dict[str, Any] = {}
    for api_key, column, label, maximum in ADMISSION_TEXT_FIELDS:
        parsed[column] = (
            _parse_optional_text(payload[api_key], label=label, maximum=maximum)
            if api_key in payload
            else current.get(column)
        )
    for api_key, column, label in ADMISSION_DATE_FIELDS:
        parsed[column] = (
            _parse_optional_date(payload[api_key], label=label)
            if api_key in payload
            else current.get(column)
        )
    for api_key, column, label in ADMISSION_DATETIME_FIELDS:
        parsed[column] = (
            _parse_optional_datetime(payload[api_key], label=label)
            if api_key in payload
            else current.get(column)
        )
    for api_key, column, label, minimum, maximum, integer in ADMISSION_NUMBER_FIELDS:
        parsed[column] = (
            _parse_optional_number(
                payload[api_key],
                label=label,
                minimum=minimum,
                maximum=maximum,
                integer=integer,
            )
            if api_key in payload
            else current.get(column)
        )
    return parsed


def _expected_version(payload: dict[str, Any], key: str = "expectedVersion") -> int:
    try:
        version = int(payload.get(key))
    except (TypeError, ValueError) as exc:
        raise ValueError("Debes enviar la versión esperada del registro") from exc
    if version < 0:
        raise ValueError("La versión esperada no es válida")
    return version


def _change_reason(payload: dict[str, Any]) -> str:
    reason = str(payload.get("changeReason", "")).strip() or "Ingreso clínico completado progresivamente por el usuario"
    if not 3 <= len(reason) <= 300:
        raise ValueError("Indica un motivo del cambio entre 3 y 300 caracteres")
    return reason


def _snapshot(episode: dict[str, Any]) -> dict[str, Any]:
    return {
        "episodeId": episode["id"],
        "patientId": episode["patient_id"],
        "displayAlias": episode["display_alias"],
        "ageYears": episode["age_years"],
        "status": episode["status"],
        "carePathway": episode["care_pathway"],
        "admissionDate": episode["admission_date"],
        "reasonForAdmission": episode["reason_for_admission"],
        "location": episode["location"],
        "admissionProfile": _admission_profile_view(episode),
        "version": episode["version"],
    }


def _insert_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode: dict[str, Any],
    *,
    change_kind: str,
    change_reason: str,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO episode_revisions(
            id, episode_id, team_id, version, change_kind, change_reason,
            snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(),
            episode["id"],
            principal.team_id,
            episode["version"],
            change_kind,
            change_reason,
            json.dumps(_snapshot(episode), ensure_ascii=False, separators=(",", ":")),
            principal.user_id,
            now,
        ),
    )


def _intake_state(value: Any, requested: Any) -> str:
    if value not in {None, ""}:
        return "RECORDED"
    state = str(requested or "MISSING").upper()
    if state not in VALID_ABSENCE_STATES:
        raise ValueError("El estado de información ausente no es válido")
    return state


def _write_intake_items(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode: dict[str, Any],
    absence_states: dict[str, Any] | None,
    *,
    now: str,
) -> None:
    requested = absence_states or {}
    if not isinstance(requested, dict):
        raise ValueError("Los estados de información deben ser un objeto")
    values = {
        "display_alias": episode["display_alias"],
        "age_years": episode["age_years"],
        "care_pathway": episode["care_pathway"],
        "admission_date": episode["admission_date"],
        "reason_for_admission": episode["reason_for_admission"],
        "location": episode["location"],
        "present_illness_history": episode.get("present_illness_history"),
        "remote_history": True if any(
            episode.get(key)
            for key in (
                "medical_history", "surgical_history", "antithrombotic_therapy",
                "antithrombotic_last_dose_at", "tobacco_history", "alcohol_history",
                "substance_use_history", "gyne_ob_history", "last_menstrual_period",
                "family_history", "relevant_immunizations",
            )
        ) else None,
        "allergies_with_reactions": episode.get("allergies_with_reactions"),
        "regular_medications": episode.get("regular_medications"),
        "social_functional_context": True if any(
            episode.get(key)
            for key in ("living_situation", "baseline_function", "support_network")
        ) else None,
        "admission_vitals": True if any(
            episode.get(key) is not None
            for key in (
                "admission_temperature_c", "admission_heart_rate_bpm",
                "admission_systolic_bp", "admission_diastolic_bp",
                "admission_respiratory_rate", "admission_oxygen_saturation_pct",
                "admission_oxygen_support",
            )
        ) else None,
        "admission_physical_exam": episode.get("admission_physical_exam"),
        "admission_stability": True if any(
            episode.get(key)
            for key in (
                "admission_hemodynamic_status", "admission_respiratory_status",
                "admission_neurologic_status",
            )
        ) else None,
    }
    for field_key, label in INTAKE_FIELDS:
        state = _intake_state(values[field_key], requested.get(field_key))
        connection.execute(
            """
            INSERT INTO episode_intake_items(
                id, episode_id, team_id, field_key, label, state,
                updated_by, updated_at, version
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            ON CONFLICT(episode_id, field_key) DO UPDATE SET
                state = excluded.state,
                updated_by = excluded.updated_by,
                updated_at = excluded.updated_at,
                version = episode_intake_items.version + 1
            """,
            (
                _new_id(),
                episode["id"],
                principal.team_id,
                field_key,
                label,
                state,
                principal.user_id,
                now,
            ),
        )


def _attach_intake_items(
    connection: sqlite3.Connection, episode: dict[str, Any]
) -> dict[str, Any]:
    rows = connection.execute(
        """
        SELECT field_key, label, state, updated_at, version
        FROM episode_intake_items
        WHERE episode_id = ? AND team_id = ?
        ORDER BY CASE field_key
            WHEN 'display_alias' THEN 0
            WHEN 'age_years' THEN 1
            WHEN 'care_pathway' THEN 2
            WHEN 'admission_date' THEN 3
            WHEN 'reason_for_admission' THEN 4
            WHEN 'location' THEN 5
            WHEN 'present_illness_history' THEN 6
            WHEN 'remote_history' THEN 7
            WHEN 'allergies_with_reactions' THEN 8
            WHEN 'regular_medications' THEN 9
            WHEN 'social_functional_context' THEN 10
            WHEN 'admission_vitals' THEN 11
            WHEN 'admission_physical_exam' THEN 12
            WHEN 'admission_stability' THEN 13
            ELSE 99 END
        """,
        (episode["id"], episode["team_id"]),
    ).fetchall()
    items = [dict(row) for row in rows]
    episode["intake_items"] = items
    episode["missing_count"] = sum(
        item["state"] not in {"RECORDED", "NOT_APPLICABLE"} for item in items
    )
    return episode


def list_episodes(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    *,
    query: str | None = None,
    status: str | None = None,
    care_pathway: str | None = None,
    priority: str | None = None,
    sort: str | None = None,
) -> list[dict[str, Any]]:
    search = (query or "").strip()
    if len(search) > 100:
        raise ValueError("La búsqueda no puede superar 100 caracteres")
    normalized_status = status.upper() if status else None
    if normalized_status and normalized_status not in VALID_EPISODE_STATUSES:
        raise ValueError("El estado de episodio no es válido")
    normalized_pathway = care_pathway.upper() if care_pathway else None
    if normalized_pathway and normalized_pathway not in VALID_PATHWAYS:
        raise ValueError("El filtro de tipo de ingreso no es válido")
    normalized_priority = priority.upper() if priority else None
    if normalized_priority and normalized_priority not in VALID_PRIORITIES:
        raise ValueError("El filtro de prioridad no es válido")
    normalized_sort = str(sort or "PRIORITY").upper()
    if normalized_sort not in VALID_CENSUS_SORTS:
        raise ValueError("El criterio de orden del censo no es válido")
    order_sql = {
        "PRIORITY": "CASE COALESCE(rp.priority, 'UNSET') WHEN 'HIGH' THEN 0 WHEN 'MEDIUM' THEN 1 WHEN 'LOW' THEN 2 ELSE 3 END, p.display_alias COLLATE NOCASE",
        "NAME": "p.display_alias COLLATE NOCASE",
        "RECENT": "e.updated_at DESC, p.display_alias COLLATE NOCASE",
        # Por día de hospitalización: primero quien lleva más tiempo. Un ingreso sin fecha
        # no se inventa ni se pone al principio; queda al final, declarado como lo que es.
        "STAY": "e.admission_date IS NULL, e.admission_date, p.display_alias COLLATE NOCASE",
    }[normalized_sort]

    conditions = ["e.team_id = ?"]
    parameters: list[Any] = [principal.user_id, principal.user_id, principal.team_id]
    if normalized_status:
        conditions.append("e.status = ?")
        parameters.append(normalized_status)
    else:
        conditions.append("e.status IN ('DRAFT', 'ACTIVE', 'TRANSFER')")
    if normalized_pathway:
        conditions.append("e.care_pathway = ?")
        parameters.append(normalized_pathway)
    if normalized_priority:
        conditions.append("COALESCE(rp.priority, 'UNSET') = ?")
        parameters.append(normalized_priority)
    if search:
        conditions.append(
            "(p.display_alias LIKE ? ESCAPE '\\' OR "
            "COALESCE(e.reason_for_admission, '') LIKE ? ESCAPE '\\' OR "
            "COALESCE(e.location, '') LIKE ? ESCAPE '\\')"
        )
        escaped = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        wildcard = f"%{escaped}%"
        parameters.extend([wildcard, wildcard, wildcard])

    rows = connection.execute(
        f"""
        SELECT
            e.id, e.team_id, e.status, e.care_pathway, e.admission_date,
            e.reason_for_admission, e.location, e.updated_at, e.version,
            p.display_alias, p.age_years,
            COALESCE(rp.priority, 'UNSET') AS priority,
            rp.reason AS priority_reason,
            COALESCE(rp.version, 0) AS priority_version,
            (
                SELECT COUNT(*) FROM episode_intake_items ii
                WHERE ii.episode_id = e.id AND ii.team_id = e.team_id
                AND ii.state NOT IN ('RECORDED', 'NOT_APPLICABLE')
            ) AS missing_count,
            (
                SELECT COUNT(*) FROM clinical_tasks ct
                WHERE ct.episode_id = e.id AND ct.team_id = e.team_id
                AND ct.status IN ('DRAFT', 'PENDING', 'IN_PROGRESS', 'WAITING')
            ) AS open_task_count,
            (
                SELECT COUNT(*) FROM clinical_tasks ct
                WHERE ct.episode_id = e.id AND ct.team_id = e.team_id
                AND ct.priority = 'CRITICAL'
                AND ct.status IN ('DRAFT', 'PENDING', 'IN_PROGRESS', 'WAITING')
            ) AS critical_task_count,
            (
                SELECT COUNT(*) FROM clinical_tasks ct
                WHERE ct.episode_id = e.id AND ct.team_id = e.team_id
                AND ct.due_at IS NOT NULL AND ct.due_at < ?
                AND ct.status IN ('DRAFT', 'PENDING', 'IN_PROGRESS', 'WAITING')
            ) AS overdue_task_count,
            -- El pendiente que viene: lo vencido primero, después lo crítico, después el
            -- plazo más cercano. Un recuento dice cuánto falta; esto dice qué falta, que
            -- es lo que se necesita para decidir a quién ver primero.
            (
                SELECT ct.title FROM clinical_tasks ct
                WHERE ct.episode_id = e.id AND ct.team_id = e.team_id
                AND ct.status IN ('DRAFT', 'PENDING', 'IN_PROGRESS', 'WAITING')
                ORDER BY
                    CASE WHEN ct.due_at IS NOT NULL AND ct.due_at < ? THEN 0 ELSE 1 END,
                    CASE ct.priority WHEN 'CRITICAL' THEN 0 WHEN 'HIGH' THEN 1
                                     WHEN 'ROUTINE' THEN 2 ELSE 3 END,
                    ct.due_at IS NULL, ct.due_at, ct.created_at
                LIMIT 1
            ) AS next_task_title,
            (
                SELECT ct.due_at FROM clinical_tasks ct
                WHERE ct.episode_id = e.id AND ct.team_id = e.team_id
                AND ct.status IN ('DRAFT', 'PENDING', 'IN_PROGRESS', 'WAITING')
                ORDER BY
                    CASE WHEN ct.due_at IS NOT NULL AND ct.due_at < ? THEN 0 ELSE 1 END,
                    CASE ct.priority WHEN 'CRITICAL' THEN 0 WHEN 'HIGH' THEN 1
                                     WHEN 'ROUTINE' THEN 2 ELSE 3 END,
                    ct.due_at IS NULL, ct.due_at, ct.created_at
                LIMIT 1
            ) AS next_task_due_at
        FROM hospital_episodes e
        JOIN patients p ON p.id = e.patient_id AND p.team_id = e.team_id
        JOIN team_memberships tm
            ON tm.team_id = e.team_id
            AND tm.user_id = ?
            AND tm.active = 1
        LEFT JOIN round_priorities rp
            ON rp.episode_id = e.id AND rp.user_id = ?
        WHERE {' AND '.join(conditions)}
        ORDER BY {order_sql}
        """,
        # Tres marcas «ahora»: vencidos, y el orden del pendiente que viene en sus dos
        # subconsultas. Se pasa el mismo instante a las tres para que no se contradigan.
        [utc_iso(), utc_iso(), utc_iso(), *parameters],
    ).fetchall()
    return [_episode_view(row) for row in rows]


def get_episode(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT
            e.*,
            p.display_alias, p.age_years, p.fictional_confirmed,
            COALESCE(rp.priority, 'UNSET') AS priority,
            rp.reason AS priority_reason,
            COALESCE(rp.version, 0) AS priority_version
        FROM hospital_episodes e
        JOIN patients p ON p.id = e.patient_id AND p.team_id = e.team_id
        JOIN team_memberships tm
            ON tm.team_id = e.team_id
            AND tm.user_id = ? AND tm.active = 1
        LEFT JOIN round_priorities rp
            ON rp.episode_id = e.id AND rp.user_id = ?
        WHERE e.id = ? AND e.team_id = ?
        LIMIT 1
        """,
        (principal.user_id, principal.user_id, episode_id, principal.team_id),
    ).fetchone()
    if not row:
        return None
    return _attach_intake_items(connection, _episode_view(row))


def create_episode(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    alias = str(payload.get("displayAlias", "")).strip()
    if not 2 <= len(alias) <= 80:
        raise ValueError("La identificación ficticia debe tener entre 2 y 80 caracteres")
    if payload.get("fictionalConfirmed") is not True:
        raise ValueError("Debes confirmar que el paciente es completamente ficticio")

    age = _parse_age(payload.get("ageYears"))
    pathway = _parse_pathway(payload.get("carePathway"))
    admission_date = _parse_admission_date(payload.get("admissionDate"))
    reason = _parse_optional_text(
        payload.get("reasonForAdmission"),
        label="El motivo de hospitalización",
        maximum=500,
    )
    location = _parse_optional_text(
        payload.get("location"), label="La ubicación", maximum=80
    )
    admission_profile = _parse_admission_profile(payload)

    patient_id = _new_id()
    episode_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO patients(
            id, team_id, display_alias, age_years, fictional_confirmed,
            created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 1, ?, ?, ?)
        """,
        (patient_id, principal.team_id, alias, age, principal.user_id, now, now),
    )
    profile_columns = ", ".join(ADMISSION_PROFILE_COLUMNS)
    profile_placeholders = ", ".join("?" for _ in ADMISSION_PROFILE_COLUMNS)
    connection.execute(
        f"""
        INSERT INTO hospital_episodes(
            id, patient_id, team_id, status, care_pathway, admission_date,
            reason_for_admission, location, created_by, responsible_user_id,
            created_at, updated_at, {profile_columns}
        ) VALUES (?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?, ?, ?, {profile_placeholders})
        """,
        (
            episode_id, patient_id, principal.team_id, pathway, admission_date,
            reason, location, principal.user_id, principal.user_id, now, now,
            *(admission_profile[column] for column in ADMISSION_PROFILE_COLUMNS),
        ),
    )
    episode = get_episode(connection, principal, episode_id)
    ensure_present(episode, "episode")
    _write_intake_items(
        connection,
        principal,
        episode,
        payload.get("absenceStates"),
        now=now,
    )
    episode = get_episode(connection, principal, episode_id)
    ensure_present(episode, "episode")
    _insert_revision(
        connection,
        principal,
        episode,
        change_kind="CREATED",
        change_reason="Creación explícita de episodio ficticio vacío",
        now=now,
    )
    connection.execute(
        """
        INSERT INTO episode_state_transitions(
            id, episode_id, team_id, from_status, to_status, reason,
            open_work_count, reconciliation_action, reconciliation_note,
            actor_user_id, occurred_at, version_before, version_after
        ) VALUES (?, ?, ?, NULL, 'DRAFT', ?, 0, 'NOT_REQUIRED', NULL, ?, ?, 0, 1)
        """,
        (
            _new_id(), episode_id, principal.team_id,
            "Creación de episodio ficticio", principal.user_id, now,
        ),
    )
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="EPISODE_CREATED",
        entity_type="HospitalEpisode",
        entity_id=episode_id,
        request_id=request_id,
        after=_snapshot(episode),
        metadata={
            "dataPolicy": "synthetic-only",
            "missingCount": episode["missing_count"],
        },
    )
    return episode


def update_episode(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = get_episode(connection, principal, episode_id)
    if not current:
        raise LookupError("Episodio no encontrado")
    expected = _expected_version(payload)
    if current["version"] != expected:
        raise ConflictError(
            f"El episodio cambió: esperabas la versión {expected} y la actual es {current['version']}"
        )
    reason = _change_reason(payload)
    editable_keys = {
        "displayAlias", "ageYears", "carePathway", "admissionDate",
        "reasonForAdmission", "location", "absenceStates",
    } | {
        item[0]
        for item in (
            *ADMISSION_TEXT_FIELDS,
            *ADMISSION_DATE_FIELDS,
            *ADMISSION_DATETIME_FIELDS,
            *ADMISSION_NUMBER_FIELDS,
        )
    }
    if not editable_keys.intersection(payload):
        raise ValueError("No se enviaron campos editables")

    alias = (
        str(payload["displayAlias"]).strip()
        if "displayAlias" in payload
        else current["display_alias"]
    )
    if not 2 <= len(alias) <= 80:
        raise ValueError("La identificación ficticia debe tener entre 2 y 80 caracteres")
    age = _parse_age(payload["ageYears"]) if "ageYears" in payload else current["age_years"]
    pathway = (
        _parse_pathway(payload["carePathway"])
        if "carePathway" in payload
        else current["care_pathway"]
    )
    admission_date = (
        _parse_admission_date(payload["admissionDate"])
        if "admissionDate" in payload
        else current["admission_date"]
    )
    admission_reason = (
        _parse_optional_text(
            payload["reasonForAdmission"],
            label="El motivo de hospitalización",
            maximum=500,
        )
        if "reasonForAdmission" in payload
        else current["reason_for_admission"]
    )
    location = (
        _parse_optional_text(payload["location"], label="La ubicación", maximum=80)
        if "location" in payload
        else current["location"]
    )
    admission_profile = _parse_admission_profile(payload, current)

    before = _snapshot(current)
    now = utc_iso()
    connection.execute(
        """
        UPDATE patients
        SET display_alias = ?, age_years = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ?
        """,
        (alias, age, now, current["patient_id"], principal.team_id),
    )
    profile_assignments = ", ".join(
        f"{column} = ?" for column in ADMISSION_PROFILE_COLUMNS
    )
    cursor = connection.execute(
        f"""
        UPDATE hospital_episodes
        SET care_pathway = ?, admission_date = ?, reason_for_admission = ?,
            location = ?, {profile_assignments}, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (
            pathway, admission_date, admission_reason, location,
            *(admission_profile[column] for column in ADMISSION_PROFILE_COLUMNS),
            now,
            episode_id, principal.team_id, expected,
        ),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El episodio fue modificado por otra sesión; recarga antes de guardar")
    updated = get_episode(connection, principal, episode_id)
    ensure_present(updated, "updated")
    _write_intake_items(
        connection,
        principal,
        updated,
        payload.get("absenceStates"),
        now=now,
    )
    updated = get_episode(connection, principal, episode_id)
    ensure_present(updated, "updated")
    _insert_revision(
        connection,
        principal,
        updated,
        change_kind="UPDATED",
        change_reason=reason,
        now=now,
    )
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="EPISODE_UPDATED",
        entity_type="HospitalEpisode",
        entity_id=episode_id,
        request_id=request_id,
        before=before,
        after=_snapshot(updated),
        metadata={"changeReason": reason, "missingCount": updated["missing_count"]},
    )
    return updated


def _count_open_work(
    connection: sqlite3.Connection, *, episode_id: str, team_id: str
) -> int:
    exists = connection.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'clinical_tasks'"
    ).fetchone()
    if not exists:
        return 0
    return int(
        connection.execute(
            """
            SELECT COUNT(*) FROM clinical_tasks
            WHERE episode_id = ? AND team_id = ?
            AND status NOT IN ('COMPLETED', 'CANCELLED', 'NOT_DONE')
            """,
            (episode_id, team_id),
        ).fetchone()[0]
    )


def transition_episode(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = get_episode(connection, principal, episode_id)
    if not current:
        raise LookupError("Episodio no encontrado")
    expected = _expected_version(payload)
    if current["version"] != expected:
        raise ConflictError(
            f"El episodio cambió: esperabas la versión {expected} y la actual es {current['version']}"
        )
    target = str(payload.get("targetStatus", "")).upper()
    if target not in VALID_EPISODE_STATUSES:
        raise ValueError("El estado de destino no es válido")
    if target not in ALLOWED_TRANSITIONS[current["status"]]:
        raise ValueError(
            f"No se permite cambiar de {current['status']} a {target}"
        )
    reason = str(payload.get("reason", "")).strip()
    if not 3 <= len(reason) <= 300:
        raise ValueError("Indica un motivo de transición entre 3 y 300 caracteres")

    open_work_count = 0
    reconciliation_action = "NOT_REQUIRED"
    reconciliation_note = None
    itemized_reconciliation = False
    if target in {"TRANSFER", "DISCHARGED", "CANCELLED"}:
        open_work_count = _count_open_work(
            connection, episode_id=episode_id, team_id=principal.team_id
        )
        if open_work_count == 0:
            reconciliation_action = "NO_OPEN_WORK"
        else:
            itemized_reconciliation = connection.execute(
                "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'episode_task_reconciliations'"
            ).fetchone() is not None
            if itemized_reconciliation:
                reconciliation_action = "ITEMIZED"
                reconciliation = payload.get("workReconciliation")
                if not isinstance(reconciliation, dict):
                    raise ValueError("Debes reconciliar individualmente el trabajo abierto")
                from .management import validate_open_task_reconciliation

                validated_count, reconciliation_note = validate_open_task_reconciliation(
                    connection, principal, episode_id, reconciliation
                )
                if validated_count != open_work_count:
                    raise ConflictError("El trabajo abierto cambió durante la reconciliación; recarga el episodio")
            else:
                reconciliation = payload.get("workReconciliation")
                if not isinstance(reconciliation, dict):
                    raise ValueError("Debes reconciliar el trabajo abierto antes de la transición")
                reconciliation_action = str(reconciliation.get("action", "")).upper()
                allowed = {"TRANSFERRED", "CANCELLED_WITH_REASON", "RETAINED_WITH_OWNER"}
                if reconciliation_action not in allowed:
                    raise ValueError("La acción de reconciliación de trabajo no es válida")
                reconciliation_note = str(reconciliation.get("note", "")).strip()
                if not 3 <= len(reconciliation_note) <= 500:
                    raise ValueError("La reconciliación requiere una nota entre 3 y 500 caracteres")

    before = _snapshot(current)
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE hospital_episodes
        SET status = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (target, now, episode_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El episodio fue modificado por otra sesión; recarga antes de continuar")
    updated = get_episode(connection, principal, episode_id)
    ensure_present(updated, "updated")
    transition_id = _new_id()
    connection.execute(
        """
        INSERT INTO episode_state_transitions(
            id, episode_id, team_id, from_status, to_status, reason,
            open_work_count, reconciliation_action, reconciliation_note,
            actor_user_id, occurred_at, version_before, version_after
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            transition_id, episode_id, principal.team_id, current["status"], target,
            reason, open_work_count, reconciliation_action, reconciliation_note,
            principal.user_id, now, expected, updated["version"],
        ),
    )
    if itemized_reconciliation:
        from .management import reconcile_open_tasks

        open_work_count, reconciliation_action, reconciliation_note = reconcile_open_tasks(
            connection,
            principal,
            episode_id,
            payload.get("workReconciliation"),
            transition_id=transition_id,
            request_id=request_id,
            now=now,
        )
        connection.execute(
            """
            UPDATE episode_state_transitions
            SET open_work_count = ?, reconciliation_action = ?, reconciliation_note = ?
            WHERE id = ? AND team_id = ?
            """,
            (
                open_work_count,
                reconciliation_action,
                reconciliation_note,
                transition_id,
                principal.team_id,
            ),
        )
    _insert_revision(
        connection,
        principal,
        updated,
        change_kind="TRANSITIONED",
        change_reason=reason,
        now=now,
    )
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="EPISODE_STATUS_CHANGED",
        entity_type="HospitalEpisode",
        entity_id=episode_id,
        request_id=request_id,
        before=before,
        after=_snapshot(updated),
        metadata={
            "reason": reason,
            "openWorkCount": open_work_count,
            "reconciliationAction": reconciliation_action,
            "reconciliationNote": reconciliation_note,
        },
    )
    return updated


def get_episode_history(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, list[dict[str, Any]]]:
    if not get_episode(connection, principal, episode_id):
        raise LookupError("Episodio no encontrado")
    revision_rows = connection.execute(
        """
        SELECT er.id, er.version, er.change_kind, er.change_reason,
               er.snapshot_json, er.created_at, u.display_name AS actor_name
        FROM episode_revisions er
        JOIN users u ON u.id = er.changed_by
        WHERE er.episode_id = ? AND er.team_id = ?
        ORDER BY er.version DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()
    transition_rows = connection.execute(
        """
        SELECT est.id, est.from_status, est.to_status, est.reason,
               est.open_work_count, est.reconciliation_action,
               est.reconciliation_note, est.occurred_at,
               est.version_before, est.version_after,
               u.display_name AS actor_name
        FROM episode_state_transitions est
        JOIN users u ON u.id = est.actor_user_id
        WHERE est.episode_id = ? AND est.team_id = ?
        ORDER BY est.occurred_at DESC, est.version_after DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()
    revisions = []
    for row in revision_rows:
        item = dict(row)
        item["snapshot"] = json.loads(item.pop("snapshot_json"))
        revisions.append(item)
    transitions = [dict(row) for row in transition_rows]
    if connection.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'episode_task_reconciliations'"
    ).fetchone():
        by_transition = {item["id"]: item for item in transitions}
        for item in transitions:
            item["task_reconciliations"] = []
        for row in connection.execute(
            """
            SELECT etr.*, ct.title AS task_title
            FROM episode_task_reconciliations etr
            JOIN clinical_tasks ct ON ct.id = etr.task_id
            WHERE etr.episode_id = ? AND etr.team_id = ?
            ORDER BY etr.occurred_at DESC
            """,
            (episode_id, principal.team_id),
        ).fetchall():
            item = dict(row)
            if item["episode_transition_id"] in by_transition:
                by_transition[item["episode_transition_id"]]["task_reconciliations"].append(item)
    return {"revisions": revisions, "transitions": transitions}


def update_priority(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    episode = get_episode(connection, principal, episode_id)
    if not episode:
        raise LookupError("Episodio no encontrado")
    expected = _expected_version(payload, "expectedPriorityVersion")
    if episode["priority_version"] != expected:
        raise ConflictError(
            "La prioridad cambió en otra sesión; recarga antes de volver a guardar"
        )
    priority = str(payload.get("priority", "")).upper()
    if priority not in VALID_PRIORITIES:
        raise ValueError("Prioridad no válida")
    reason = None

    before = {
        "priority": episode["priority"],
        "reason": episode["priority_reason"],
        "version": episode["priority_version"],
    }
    now = utc_iso()
    if expected == 0:
        connection.execute(
            """
            INSERT INTO round_priorities(
                id, episode_id, user_id, priority, reason, updated_at, version
            ) VALUES (?, ?, ?, ?, ?, ?, 1)
            """,
            (_new_id(), episode_id, principal.user_id, priority, reason, now),
        )
        new_version = 1
    else:
        cursor = connection.execute(
            """
            UPDATE round_priorities
            SET priority = ?, reason = ?, updated_at = ?, version = version + 1
            WHERE episode_id = ? AND user_id = ? AND version = ?
            """,
            (priority, reason, now, episode_id, principal.user_id, expected),
        )
        if cursor.rowcount != 1:
            raise ConflictError("La prioridad fue modificada por otra sesión")
        new_version = expected + 1
    after = {"priority": priority, "reason": reason, "version": new_version}
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="ROUND_PRIORITY_CHANGED",
        entity_type="HospitalEpisode",
        entity_id=episode_id,
        request_id=request_id,
        before=before,
        after=after,
    )
    updated = get_episode(connection, principal, episode_id)
    ensure_present(updated, "updated")
    return updated


def list_activity(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    limit: int = 50,
) -> list[dict[str, Any]]:
    safe_limit = min(max(limit, 1), 100)
    rows = connection.execute(
        """
        SELECT ae.id, ae.occurred_at, ae.action, ae.entity_type,
               ae.entity_id, ae.after_json, u.display_name AS actor_name
        FROM audit_events ae
        LEFT JOIN users u ON u.id = ae.actor_user_id
        JOIN team_memberships tm
            ON tm.team_id = ae.team_id
            AND tm.user_id = ? AND tm.active = 1
        WHERE ae.team_id = ?
        ORDER BY ae.occurred_at DESC
        LIMIT ?
        """,
        (principal.user_id, principal.team_id, safe_limit),
    ).fetchall()
    result = []
    for row in rows:
        item = dict(row)
        item["after"] = json.loads(item.pop("after_json") or "null")
        result.append(item)
    return result
