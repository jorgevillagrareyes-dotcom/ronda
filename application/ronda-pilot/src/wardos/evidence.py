from __future__ import annotations

import json
import secrets
import sqlite3
from datetime import datetime, timezone
from typing import Any

from .audit import append_audit_event
from .repository import ConflictError, ensure_present
from .security import SessionPrincipal


def _id() -> str:
    return secrets.token_hex(16)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _episode_exists(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> None:
    row = connection.execute(
        """
        SELECT 1
        FROM hospital_episodes e
        JOIN team_memberships tm ON tm.team_id = e.team_id
        WHERE e.id = ? AND e.team_id = ? AND tm.user_id = ? AND tm.active = 1
        """,
        (episode_id, principal.team_id, principal.user_id),
    ).fetchone()
    if not row:
        raise LookupError("Episodio no encontrado")


def _setting(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
) -> dict[str, Any]:
    row = connection.execute(
        "SELECT enabled, updated_by, updated_at, version FROM evidence_library_settings WHERE team_id = ?",
        (principal.team_id,),
    ).fetchone()
    if not row:
        return {
            "enabled": False,
            "updatedBy": None,
            "updatedAt": None,
            "version": 0,
        }
    return {
        "enabled": bool(row["enabled"]),
        "updatedBy": row["updated_by"],
        "updatedAt": row["updated_at"],
        "version": row["version"],
    }


def _library_entry_view(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "slug": row["slug"],
        "title": row["title"],
        "specialty": row["specialty"],
        "conditionMatchText": row["condition_match_text"],
        "cardVersion": row["card_version"],
        "cardRevisionDate": row["card_revision_date"],
        "committeeStatus": row["committee_status"],
        "committeeReviewedBy": row["committee_reviewed_by"],
        "committeeReviewedAt": row["committee_reviewed_at"],
        "question": row["question"],
        "recommendationStrength": row["recommendation_strength"],
        "source": {
            "title": row["source_title"],
            "year": row["source_year"],
            "url": row["source_url"],
            "vaultReference": row["vault_reference"],
            "contentSha256": row["content_sha256"],
        },
        "minsalConcordance": row["minsal_concordance"],
        "essentialDataKeys": json.loads(row["essential_data_keys_json"]),
        "optionalDataKeys": json.loads(row["optional_data_keys_json"]),
        "version": row["version"],
    }


def _evaluation_view(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "episodeId": row["episode_id"],
        "libraryEntryId": row["library_entry_id"],
        "libraryEntryVersion": row["library_entry_version"],
        "status": row["status"],
        "question": row["question_snapshot"],
        "usedData": json.loads(row["used_data_json"]),
        "missingData": json.loads(row["missing_data_json"]),
        "recommendation": row["recommendation_snapshot"],
        "strength": row["strength_snapshot"],
        "source": json.loads(row["source_snapshot_json"]),
        "minsalConcordance": row["minsal_concordance_snapshot"],
        "benefitsAndRisks": row["benefits_risks_snapshot"],
        "urgency": row["urgency_snapshot"],
        "createdBy": row["created_by"],
        "createdAt": row["created_at"],
        "version": row["version"],
    }


def get_evidence_bundle(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, Any]:
    _episode_exists(connection, principal, episode_id)
    entries = connection.execute(
        """
        SELECT * FROM evidence_library_entries
        WHERE active = 1 AND (team_id IS NULL OR team_id = ?)
        ORDER BY specialty, title, card_revision_date DESC
        """,
        (principal.team_id,),
    ).fetchall()
    evaluations = connection.execute(
        """
        SELECT * FROM clinical_suggestion_evaluations
        WHERE episode_id = ? AND team_id = ?
        ORDER BY created_at DESC, rowid DESC LIMIT 20
        """,
        (episode_id, principal.team_id),
    ).fetchall()
    return {
        "setting": _setting(connection, principal),
        "library": [_library_entry_view(row) for row in entries],
        "evaluations": [_evaluation_view(row) for row in evaluations],
        "contracts": {
            "managerWorksWhenDisabled": True,
            "readsConfirmedDataOnly": True,
            "neverMutatesHumanPlan": True,
            "neverMutatesTasks": True,
            "missingEssentialDataWithholdsRecommendation": True,
            "committeeStatusIsMetadataOnly": True,
        },
    }


def set_library_enabled(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    if not isinstance(payload.get("enabled"), bool):
        raise ValueError("Debes indicar si la biblioteca queda activada o desactivada")
    try:
        expected = int(payload.get("expectedVersion", -1))
    except (TypeError, ValueError) as error:
        raise ValueError("La versión esperada no es válida") from error
    current = _setting(connection, principal)
    if current["version"] != expected:
        raise ConflictError("La configuración de evidencia cambió; recarga antes de guardar")
    now = _now()
    enabled = 1 if payload["enabled"] else 0
    if current["version"] == 0:
        connection.execute(
            """
            INSERT INTO evidence_library_settings(team_id, enabled, updated_by, updated_at, version)
            VALUES (?, ?, ?, ?, 1)
            """,
            (principal.team_id, enabled, principal.user_id, now),
        )
    else:
        cursor = connection.execute(
            """
            UPDATE evidence_library_settings
            SET enabled = ?, updated_by = ?, updated_at = ?, version = version + 1
            WHERE team_id = ? AND version = ?
            """,
            (enabled, principal.user_id, now, principal.team_id, expected),
        )
        if cursor.rowcount != 1:
            raise ConflictError("La configuración de evidencia fue modificada por otra sesión")
    updated = _setting(connection, principal)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="EVIDENCE_LIBRARY_SETTING_CHANGED",
        entity_type="EvidenceLibrarySetting",
        entity_id=principal.team_id,
        request_id=request_id,
        before=current,
        after=updated,
        metadata={"containsClinicalContent": False},
    )
    return updated


def _used_item(
    key: str,
    label: str,
    source_type: str,
    source_id: str,
    value: Any,
    confirmed_at: str | None,
) -> dict[str, Any]:
    return {
        "key": key,
        "label": label,
        "sourceType": source_type,
        "sourceId": source_id,
        "value": value,
        "confirmedAt": confirmed_at,
    }


def evaluate_episode(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    request_id: str,
) -> dict[str, Any]:
    _episode_exists(connection, principal, episode_id)
    setting = _setting(connection, principal)
    if not setting["enabled"]:
        return {
            "status": "LIBRARY_DISABLED",
            "suggestion": None,
            "withheld": None,
            "message": "La biblioteca está desactivada; la gestión clínica continúa sin cambios.",
        }

    entry = connection.execute(
        """
        SELECT ele.*
        FROM evidence_library_entries ele
        WHERE ele.active = 1 AND (ele.team_id IS NULL OR ele.team_id = ?)
          AND EXISTS (
              SELECT 1 FROM clinical_problems cp
              WHERE cp.episode_id = ? AND cp.team_id = ? AND cp.status = 'ACTIVE'
                AND instr(lower(cp.title), lower(ele.condition_match_text)) > 0
          )
        ORDER BY CASE WHEN ele.team_id = ? THEN 0 ELSE 1 END,
                 ele.card_revision_date DESC, ele.version DESC
        LIMIT 1
        """,
        (principal.team_id, episode_id, principal.team_id, principal.team_id),
    ).fetchone()
    if not entry:
        return {
            "status": "NO_APPLICABLE_ENTRY",
            "suggestion": None,
            "withheld": None,
            "message": "No existe una ficha versionada aplicable a un problema activo confirmado.",
        }

    used: list[dict[str, Any]] = []
    missing: list[dict[str, Any]] = []
    problem = connection.execute(
        """
        SELECT id, title, status, last_evaluated_at
        FROM clinical_problems
        WHERE episode_id = ? AND team_id = ? AND status = 'ACTIVE'
          AND instr(lower(title), lower(?)) > 0
        ORDER BY updated_at DESC LIMIT 1
        """,
        (episode_id, principal.team_id, entry["condition_match_text"]),
    ).fetchone()
    if problem:
        used.append(_used_item(
            "active_appendicitis_problem", "Problema activo", "ClinicalProblem",
            problem["id"], {"title": problem["title"], "status": problem["status"]},
            problem["last_evaluated_at"],
        ))
    else:
        missing.append({"key": "active_appendicitis_problem", "label": "Problema activo de apendicitis", "required": True})

    encounter = connection.execute(
        """
        SELECT id, status, encounter_type, period_start, period_end, confirmed_at, updated_at
        FROM clinical_encounters
        WHERE episode_id = ? AND team_id = ? AND status IN ('CONFIRMED','CORRECTED')
        ORDER BY period_end DESC, updated_at DESC LIMIT 1
        """,
        (episode_id, principal.team_id),
    ).fetchone()
    if encounter:
        used.append(_used_item(
            "confirmed_current_encounter", "Último encuentro confirmado", "ClinicalEncounter",
            encounter["id"], {
                "status": encounter["status"], "type": encounter["encounter_type"],
                "periodStart": encounter["period_start"], "periodEnd": encounter["period_end"],
            }, encounter["confirmed_at"] or encounter["updated_at"],
        ))
    else:
        missing.append({"key": "confirmed_current_encounter", "label": "Encuentro clínico confirmado o corregido", "required": True})

    plans = connection.execute(
        """
        SELECT id, text, action_type, version, updated_at
        FROM human_plan_entries
        WHERE episode_id = ? AND team_id = ?
        ORDER BY updated_at DESC LIMIT 10
        """,
        (episode_id, principal.team_id),
    ).fetchall()
    if plans:
        used.append(_used_item(
            "human_plan", "Plan escrito por el profesional", "HumanPlanEntry",
            plans[0]["id"], [
                {"id": row["id"], "text": row["text"], "actionType": row["action_type"], "version": row["version"]}
                for row in plans
            ], plans[0]["updated_at"],
        ))
    else:
        missing.append({"key": "human_plan", "label": "Plan humano documentado", "required": True})

    labs = connection.execute(
        """
        SELECT lr.id, ac.name, lr.value_numeric, lr.value_text, lr.unit,
               lr.status, lr.sample_datetime, lr.result_datetime, lr.updated_at
        FROM lab_results lr JOIN analyte_catalog ac ON ac.id = lr.analyte_id
        WHERE lr.episode_id = ? AND lr.team_id = ? AND lr.status IN ('AVAILABLE','REVIEWED','INCORPORATED')
        ORDER BY COALESCE(lr.sample_datetime, lr.result_datetime, lr.updated_at) DESC LIMIT 20
        """,
        (episode_id, principal.team_id),
    ).fetchall()
    if labs:
        used.append(_used_item(
            "reviewed_laboratory", "Laboratorio revisado", "LabResult", labs[0]["id"],
            [
                {
                    "id": row["id"], "analyte": row["name"],
                    "value": row["value_numeric"] if row["value_numeric"] is not None else row["value_text"],
                    "unit": row["unit"], "status": row["status"],
                }
                for row in labs
            ], labs[0]["sample_datetime"] or labs[0]["result_datetime"] or labs[0]["updated_at"],
        ))
    else:
        missing.append({"key": "reviewed_laboratory", "label": "Laboratorio revisado o incorporado", "required": False})

    essential_keys = set(json.loads(entry["essential_data_keys_json"]))
    missing_essential = [item for item in missing if item["key"] in essential_keys]
    status = "WITHHELD_MISSING_DATA" if missing_essential else "PROPOSED"
    recommendation = None if missing_essential else entry["recommendation_text"]
    strength = None if missing_essential else entry["recommendation_strength"]
    source = {
        "title": entry["source_title"],
        "year": entry["source_year"],
        "url": entry["source_url"],
        "vaultReference": entry["vault_reference"],
        "cardVersion": entry["card_version"],
        "cardRevisionDate": entry["card_revision_date"],
        "contentSha256": entry["content_sha256"],
        "committeeStatus": entry["committee_status"],
    }
    evaluation_id = _id()
    now = _now()
    connection.execute(
        """
        INSERT INTO clinical_suggestion_evaluations(
            id, episode_id, team_id, library_entry_id, library_entry_version,
            status, question_snapshot, used_data_json, missing_data_json,
            recommendation_snapshot, strength_snapshot, source_snapshot_json,
            minsal_concordance_snapshot, benefits_risks_snapshot, urgency_snapshot,
            created_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            evaluation_id, episode_id, principal.team_id, entry["id"], entry["version"],
            status, entry["question"], json.dumps(used, ensure_ascii=False, separators=(",", ":")),
            json.dumps(missing, ensure_ascii=False, separators=(",", ":")), recommendation, strength,
            json.dumps(source, ensure_ascii=False, separators=(",", ":")), entry["minsal_concordance"],
            entry["benefits_risks_text"], entry["urgency_text"], principal.user_id, now,
        ),
    )
    row = connection.execute(
        "SELECT * FROM clinical_suggestion_evaluations WHERE id = ?",
        (evaluation_id,),
    ).fetchone()
    ensure_present(row, "row")
    evaluation = _evaluation_view(row)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="CLINICAL_SUGGESTION_EVALUATED",
        entity_type="ClinicalSuggestionEvaluation",
        entity_id=evaluation_id,
        request_id=request_id,
        after=evaluation,
        metadata={
            "containsClinicalContent": True,
            "recommendationWithheld": bool(missing_essential),
            "humanPlanMutated": False,
            "tasksMutated": False,
        },
    )
    if missing_essential:
        return {
            "status": status,
            "suggestion": None,
            "withheld": evaluation,
            "message": "No se emite una propuesta porque faltan datos esenciales confirmados.",
        }
    return {
        "status": status,
        "suggestion": evaluation,
        "withheld": None,
        "message": "Propuesta separada generada desde datos confirmados; requiere juicio profesional.",
    }
