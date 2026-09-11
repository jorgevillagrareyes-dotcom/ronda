"""Renderiza la hoja impresa en una instancia efímera y sintética, para poder mirarla.

La hoja se imprimió sin ningún formato durante semanas porque la política de seguridad
bloquea el estilo en línea y ninguna prueba de texto podía verlo. Un documento de papel
se revisa mirándolo: esto levanta un servidor temporal con un caso ficticio completo,
abre la hoja en un navegador real y guarda la captura y el PDF A4.

    py -3.12 scripts/print_preview.py [--out carpeta]

La base vive en un directorio temporal y se borra al terminar. No toca ninguna base real.
"""
from __future__ import annotations

from dataclasses import replace
from pathlib import Path
import argparse
import os
import shutil
import subprocess
import sys
import tempfile
import threading


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.clinical import confirm_encounter, create_encounter, create_lab_result, save_encounter_draft  # noqa: E402
from wardos.composition import create_antimicrobial_course, create_hospital_treatment, create_imaging_record  # noqa: E402
from wardos.config import AppConfig  # noqa: E402
from wardos.indications import save_indication_entry  # noqa: E402
from wardos.management import create_objective, create_plan_entry, create_problem, create_task, transition_objective, transition_problem, transition_task  # noqa: E402
from wardos.perioperative import create_perioperative_record  # noqa: E402
from wardos.repository import create_episode, transition_episode, update_episode  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402
from wardos.server import RondaApplication, RondaHTTPServer  # noqa: E402


DAY = "2026-08-14"
LABORATORY = [
    ("analyte-hb", 9.8, "g/dL"),
    ("analyte-wbc", 16.4, "10^3/µL"),
    ("analyte-crp", 182.0, "mg/L"),
    ("analyte-creatinine", 1.42, "mg/dL"),
    ("analyte-bun", 38.0, "mg/dL"),
    ("analyte-sodium", 133.0, "mmol/L"),
    ("analyte-potassium", 3.2, "mmol/L"),
    ("analyte-bilirubin-total", 4.7, "mg/dL"),
    ("analyte-inr", 1.6, None),
    ("analyte-lactate", 2.8, "mmol/L"),
    # Par de líquido y su muestra de sangre: así la hoja imprime también los cálculos.
    ("analyte-fluid-protein", 4.2, "g/dL"),
    ("analyte-total-protein", 6.8, "g/dL"),
    ("analyte-fluid-ldh", 320.0, "U/L"),
    ("analyte-ldh", 210.0, "U/L"),
]


def principal_for(database) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name, 'print-preview-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u
            JOIN team_memberships tm ON tm.user_id = u.id AND tm.active = 1
            JOIN care_teams ct ON ct.id = tm.team_id
            ORDER BY u.created_at LIMIT 1
            """
        ).fetchone()
    return SessionPrincipal(**dict(row))


def seed_case(database, principal: SessionPrincipal) -> str:
    """Un caso ficticio con las seis secciones llenas: la hoja se juzga cargada, no vacía."""
    with database.transaction() as connection:
        episode = create_episode(connection, principal, {
            "displayAlias": "PRV-DEMO-1", "ageYears": 71, "carePathway": "URGENT",
            "admissionDate": "2026-08-08", "reasonForAdmission": "Colangitis aguda ficticia",
            "fictionalConfirmed": True,
        }, "prv-create")
        episode = transition_episode(connection, principal, episode["id"], {
            "expectedVersion": episode["version"], "targetStatus": "ACTIVE",
            "reason": "Ingreso sintético para revisar la hoja impresa",
        }, "prv-activate")
        episode = update_episode(connection, principal, episode["id"], {
            "expectedVersion": episode["version"],
            "allergiesWithReactions": "Penicilina: exantema generalizado documentado en 2019.",
            "presentIllnessHistory": "Dolor en hipocondrio derecho de 12 h, ictericia progresiva y fiebre.",
            "medicalHistory": "Diabetes mellitus tipo 2, hipertensión arterial.",
            "surgicalHistory": "Herniorrafia inguinal derecha ficticia en 2014.",
            "regularMedications": "Metformina 850 mg cada 12 h. Losartán 50 mg cada 24 h.",
            "baselineFunction": "Independiente para actividades de la vida diaria.",
            "attendingName": "Dra. Tratante Ficticia",
            "admissionTemperatureC": 38.4,
            "admissionHeartRateBpm": 104,
            "admissionSystolicBp": 118,
            "admissionDiastolicBp": 70,
            "admissionRespiratoryRate": 20,
            "admissionOxygenSaturationPct": 95.0,
            "admissionOxygenSupport": "Ambiental",
            "admissionPhysicalExam": "Ictericia de escleras. Abdomen sensible en hipocondrio derecho, Murphy positivo.",
        }, "prv-allergy")
        problem = create_problem(connection, principal, episode["id"], {
            "title": "Colangitis aguda ficticia", "problemType": "PRIMARY",
            "currentSummary": "Cuadro escrito por el profesional, sin interpretación automática.",
        }, "prv-problem")
        problem = transition_problem(connection, principal, problem["id"], {
            "expectedVersion": problem["version"], "targetStatus": "ACTIVE",
            "changeReason": "Problema confirmado",
        }, "prv-problem-active")
        comorbidity = create_problem(connection, principal, episode["id"], {
            "title": "Diabetes mellitus tipo 2 ficticia", "problemType": "COMORBIDITY",
        }, "prv-comorbidity")
        transition_problem(connection, principal, comorbidity["id"], {
            "expectedVersion": comorbidity["version"], "targetStatus": "ACTIVE",
            "changeReason": "Antecedente confirmado",
        }, "prv-comorbidity-active")
        create_antimicrobial_course(connection, principal, episode["id"], {
            "agentName": "Piperacilina/tazobactam ficticia", "route": "EV",
            "indication": "Colangitis", "startedAt": "2026-08-08T20:00:00+00:00",
        }, "prv-antimicrobial")
        create_hospital_treatment(connection, principal, episode["id"], {
            "name": "Piperacilina/tazobactam ficticia", "dose": "4,5 g", "route": "EV",
            "frequency": "cada 8 h", "treatmentKind": "MEDICATION",
        }, "prv-treatment-1")
        create_hospital_treatment(connection, principal, episode["id"], {
            "name": "Suero fisiológico ficticio", "dose": "1.000 mL", "route": "EV",
            "frequency": "cada 12 h", "treatmentKind": "MEDICATION",
            "categoryCode": "FLUID_ELECTROLYTE",
        }, "prv-treatment-2")
        create_hospital_treatment(connection, principal, episode["id"], {
            "name": "Ondansetrón ficticio", "dose": "4 mg", "route": "EV", "frequency": "SOS",
            "treatmentKind": "MEDICATION", "isConditional": True,
            "conditionText": "Náuseas o vómitos",
        }, "prv-treatment-3")
        create_perioperative_record(connection, principal, episode["id"], {
            "plannedProcedure": "CPRE ficticia con papilotomía", "urgency": "URGENT",
            "actualProcedure": "CPRE ficticia con extracción de cálculo",
            "intraoperativeEvents": "Sin incidentes informados por el equipo.",
        }, "prv-procedure")
        create_imaging_record(connection, principal, episode["id"], {
            "studyType": "Ecografía abdominal ficticia",
            "resultText": "Vía biliar dilatada; hallazgos transcritos del informe.",
            "humanSummary": "Dilatación de vía biliar informada.",
        }, "prv-imaging")
        plan = create_plan_entry(connection, principal, episode["id"], {
            "problemId": problem["id"], "actionType": "TREATMENT",
            "text": "Mantener antimicrobiano y reevaluar tras la CPRE.",
        }, "prv-plan-1")
        create_plan_entry(connection, principal, episode["id"], {
            "problemId": problem["id"], "actionType": "MONITORING",
            "text": "Control de pruebas hepáticas mañana.",
            "conditionText": "Si persiste la ictericia",
        }, "prv-plan-2")
        objective = create_objective(connection, principal, episode["id"], {
            "problemId": problem["id"], "formulation": "Resolver la obstrucción biliar",
            "observableCriteria": "Bilirrubina en descenso y sin fiebre por 48 h",
        }, "prv-objective")
        transition_objective(connection, principal, objective["id"], {
            "expectedVersion": objective["version"], "targetState": "ACTIVE",
            "changeReason": "Objetivo aceptado",
        }, "prv-objective-active")
        for title, priority, due in (
            ("Revisar hemocultivos ficticios", "CRITICAL", "2026-08-15T06:00:00+00:00"),
            ("Solicitar control de bilirrubina", "ROUTINE", "2026-08-16T12:00:00+00:00"),
            ("Avisar a cirugía el resultado de la CPRE", "HIGH", "2026-08-15T18:00:00+00:00"),
        ):
            task = create_task(connection, principal, episode["id"], {
                "title": title, "problemId": problem["id"], "planEntryId": plan["id"],
                "ownerUserId": principal.user_id, "priority": priority,
                "priorityReason": "Riesgo ficticio visible" if priority != "ROUTINE" else None,
                "dueAt": due,
            }, f"prv-task-{title[:8]}")
            transition_task(connection, principal, task["id"], {
                "expectedVersion": task["version"], "targetStatus": "PENDING",
                "reason": "Pendiente confirmado",
            }, f"prv-task-pending-{title[:8]}")
        encounter = create_encounter(connection, principal, episode["id"], {
            "encounterType": "DAILY", "periodStart": f"{DAY}T08:00:00+00:00",
            "periodEnd": f"{DAY}T09:00:00+00:00",
        }, "prv-encounter")
        encounter = save_encounter_draft(connection, principal, encounter["id"], {
            "expectedVersion": encounter["version"],
            "components": {
                "SUBJECTIVE": {"state": "RECORDED", "content": {"narrative": {"state": "RECORDED", "value": "Refiere menos dolor; tolera régimen líquido."}}},
                "VITAL_SIGNS": {"state": "RECORDED", "content": {"items": {"heartRate": {"state": "RECORDED", "value": 88}, "temperature": {"state": "RECORDED", "value": 37.4}}}},
                "PHYSICAL_EXAM": {"state": "RECORDED", "content": {"systems": {"abdominal": {"state": "RECORDED", "value": "Abdomen blando, dolor leve en hipocondrio derecho."}}}},
            },
        }, "prv-encounter-save")
        confirm_encounter(connection, principal, encounter["id"], {
            "expectedVersion": encounter["version"],
        }, "prv-encounter-confirm")
        for section, text in (
            ("REST", "Reposo relativo, levantar asistido"),
            ("DIET", "Régimen líquido fraccionado"),
            ("FLUIDS", "Suero fisiológico 1.000 mL cada 12 h"),
            ("ANTIBIOTICS", "Piperacilina/tazobactam 4,5 g EV cada 8 h · día 4"),
            ("ANALGESIA", "Paracetamol 1 g EV cada 8 h. Rescate con metamizol."),
            ("THROMBOPROPHYLAXIS", "Enoxaparina 40 mg subcutánea cada 24 h"),
            ("MONITORING", "Signos vitales cada 6 h. Avisar fiebre sobre 38,5 °C."),
            ("OTHER", "Preparar pabellón para CPRE. Ayuno desde medianoche."),
        ):
            save_indication_entry(connection, principal, episode["id"], {
                "sectionCode": section, "text": text,
            }, f"prv-ind-{section}")
        for analyte_id, value, unit in LABORATORY:
            create_lab_result(connection, principal, episode["id"], {
                "analyteId": analyte_id, "valueNumeric": value, "unit": unit,
                "sampleDatetime": f"{DAY}T06:30:00+00:00", "humanConfirmed": True,
            }, f"prv-lab-{analyte_id}")
    return episode["id"]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=PROJECT_ROOT / "data" / "print-preview")
    arguments = parser.parse_args()
    node = os.environ.get("WARDOS_TEST_NODE") or shutil.which("node")
    if not node:
        raise SystemExit("Se requiere Node.js para abrir la hoja en un navegador real.")
    arguments.out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="ronda-print-preview-") as temp:
        app = RondaApplication(AppConfig(
            project_root=PROJECT_ROOT, environment="test", host="127.0.0.1", port=0,
            database_path=Path(temp) / "print-preview.sqlite3", session_hours=1, cookie_secure=False,
        ))
        user = bootstrap_individual_pilot(
            app.database, email="print@example.test",
            display_name="Revisor ficticio de impresión", password="clave-solo-simulacion",
        )
        app.config = replace(app.config, local_pilot_user_id=user["user_id"])
        principal = principal_for(app.database)
        episode_id = seed_case(app.database, principal)
        server = RondaHTTPServer(("127.0.0.1", 0), app.handler_class())
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            result = subprocess.run(
                [node, str(PROJECT_ROOT / "tests/browser/print-sheet.cjs")],
                env={
                    **os.environ,
                    "WARDOS_TEST_URL": f"http://127.0.0.1:{server.server_port}",
                    "RONDA_PRINT_EPISODE": episode_id,
                    "RONDA_PRINT_OUT": str(arguments.out),
                },
                cwd=PROJECT_ROOT, timeout=600,
            )
            return result.returncode
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
