from datetime import datetime
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
from pathlib import Path
import json
import tempfile
import threading
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.config import AppConfig  # noqa: E402
from wardos.server import WardOSApplication, WardOSHTTPServer  # noqa: E402


class CompleteClinicalFlowHttpTests(unittest.TestCase):
    """Recorrido único, real por HTTP y persistente de ingreso a visita."""

    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory(prefix="wardos-complete-flow-")
        config = AppConfig(
            project_root=PROJECT_ROOT,
            environment="test",
            host="127.0.0.1",
            port=0,
            database_path=Path(self.tempdir.name) / "complete-flow.sqlite3",
            session_hours=1,
            cookie_secure=False,
        )
        self.application = WardOSApplication(config)
        bootstrap_individual_pilot(
            self.application.database,
            email="flujo@example.test",
            display_name="Profesional ficticio de flujo",
            password="clave-ficticia-de-flujo",
        )
        self.server = WardOSHTTPServer(("127.0.0.1", 0), self.application.handler_class())
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.port = self.server.server_address[1]

    def tearDown(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        self.tempdir.cleanup()

    def request(self, method: str, path: str, body=None, headers=None):
        connection = HTTPConnection("127.0.0.1", self.port, timeout=3)
        payload = json.dumps(body).encode("utf-8") if body is not None else None
        request_headers = {"Origin": f"http://127.0.0.1:{self.port}", **(headers or {})}
        if payload is not None:
            request_headers["Content-Type"] = "application/json"
            request_headers["Content-Length"] = str(len(payload))
        connection.request(method, path, body=payload, headers=request_headers)
        response = connection.getresponse()
        data = json.loads(response.read().decode("utf-8"))
        result = response.status, data, dict(response.getheaders())
        connection.close()
        return result

    def login(self):
        status, data, headers = self.request(
            "POST",
            "/api/session",
            {"email": "flujo@example.test", "password": "clave-ficticia-de-flujo"},
        )
        self.assertEqual(200, status, data)
        cookie = headers["Set-Cookie"].split(";", 1)[0]
        auth_headers = {"Cookie": cookie, "X-CSRF-Token": data["csrfToken"]}
        status, session, _ = self.request("GET", "/api/session", headers={"Cookie": cookie})
        self.assertEqual(200, status, session)
        return auth_headers, session["user"]

    def api(self, expected_status: int, method: str, path: str, headers, body=None):
        status, data, _ = self.request(method, path, body, headers)
        self.assertEqual(expected_status, status, data)
        return data

    def test_new_patient_to_live_visit_survives_relogin_without_cross_patient_data(self) -> None:
        headers, user = self.login()

        created = self.api(
            201,
            "POST",
            "/api/episodes",
            headers,
            {"displayAlias": "Caso ficticio Flujo A", "fictionalConfirmed": True},
        )["item"]
        self.assertEqual("DRAFT", created["status"])
        self.assertIsNone(created["reason_for_admission"])
        self.assertIsNone(created["admission_profile"]["presentIllnessHistory"])

        admission = self.api(
            200,
            "PATCH",
            f"/api/episodes/{created['id']}",
            headers,
            {
                "expectedVersion": created["version"],
                "activateAfterSave": True,
                "ageYears": 47,
                "carePathway": "URGENT",
                "admissionDate": "2026-08-28",
                "location": "Cama ficticia F-1",
                "reasonForAdmission": "Dolor abdominal ficticio en estudio",
                "presentIllnessHistory": "Historia de ingreso completamente ficticia.",
                "allergiesWithReactions": "Niega alergias medicamentosas",
                "admissionPhysicalExam": "Abdomen doloroso ficticio, sin otros datos asumidos.",
            },
        )["item"]
        self.assertEqual("ACTIVE", admission["status"])
        self.assertEqual(3, admission["version"])

        prioritized = self.api(
            200,
            "PATCH",
            f"/api/episodes/{created['id']}/priority",
            headers,
            {"expectedPriorityVersion": 0, "priority": "HIGH"},
        )["item"]
        self.assertEqual("HIGH", prioritized["priority"])

        encounter = self.api(
            201,
            "POST",
            f"/api/episodes/{created['id']}/encounters",
            headers,
            {"encounterType": "DAILY"},
        )["item"]
        self.assertEqual(encounter["period_start"], encounter["period_end"])
        self.assertEqual({}, encounter["components"])
        components = {
            "SUBJECTIVE": {
                "state": "RECORDED",
                "content": {
                    "narrative": {
                        "state": "RECORDED",
                        "value": "Refiere dolor ficticio en disminución.",
                    }
                },
            },
            "VITAL_SIGNS": {
                "state": "RECORDED",
                "content": {
                    "items": {
                        "heartRate": {"state": "RECORDED", "value": 82, "unit": "lpm"},
                        "temperature": {"state": "RECORDED", "value": 36.8, "unit": "°C"},
                    }
                },
            },
            "PHYSICAL_EXAM": {
                "state": "RECORDED",
                "content": {
                    "systems": {
                        "general": {"state": "RECORDED", "value": "Buen estado general ficticio"},
                        "abdominal": {"state": "RECORDED", "value": "Abdomen blando ficticio"},
                    }
                },
            },
        }
        confirmed = self.api(
            200,
            "POST",
            f"/api/encounters/{encounter['id']}/confirm",
            headers,
            {"expectedVersion": encounter["version"], "components": components},
        )
        soap = confirmed["evolutionDraft"]
        self.assertEqual("DRAFT", soap["status"])
        self.assertIn("dolor ficticio", soap["content"]["sections"]["S"]["editedText"])

        lab = self.api(
            201,
            "POST",
            f"/api/episodes/{created['id']}/lab-results",
            headers,
            {"analyteId": "analyte-crp", "valueNumeric": 42, "humanConfirmed": True},
        )["item"]
        self.assertEqual("analyte-crp", lab["analyte_id"])
        self.assertNotEqual("Glucosa", lab["analyte_name"])
        self.assertEqual("mg/L", lab["unit"])
        self.assertEqual(datetime.now().astimezone().date().isoformat(), lab["sample_datetime"])

        treatment = self.api(
            201,
            "POST",
            f"/api/episodes/{created['id']}/hospital-treatments",
            headers,
            {
                "name": "Analgesia ficticia",
                "dose": "1 unidad ficticia",
                "route": "intravenosa",
                "frequency": "cada 8 horas",
            },
        )["item"]
        self.assertEqual("ACTIVE", treatment["status"])

        imaging_payload = {
            "studyType": "Ecografía abdominal ficticia",
            "workflowStatus": "RESULT_AVAILABLE",
            "resultText": "Hallazgo ecográfico enteramente ficticio.",
            "relevantFinding": True,
        }
        draft = self.api(
            200,
            "PUT",
            f"/api/episodes/{created['id']}/imaging-draft",
            headers,
            {"expectedVersion": 0, **imaging_payload},
        )["item"]
        recovered = self.api(
            200,
            "GET",
            f"/api/episodes/{created['id']}/composition",
            {"Cookie": headers["Cookie"]},
        )
        self.assertEqual(draft["id"], recovered["imagingDraft"]["id"])
        image = self.api(
            201,
            "POST",
            f"/api/episodes/{created['id']}/imaging",
            headers,
            imaging_payload,
        )["item"]
        self.assertEqual("RESULT_AVAILABLE", image["workflow_status"])

        problem = self.api(
            201,
            "POST",
            f"/api/episodes/{created['id']}/problems",
            headers,
            {
                "title": "Problema abdominal ficticio",
                "problemType": "PRIMARY",
                "currentSummary": "Evaluación escrita por profesional ficticio.",
            },
        )["item"]
        plan = self.api(
            201,
            "POST",
            f"/api/episodes/{created['id']}/plans",
            headers,
            {
                "problemId": problem["id"],
                "text": "Continuar observación ficticia y revisar resultado.",
                "actionType": "MONITORING",
            },
        )["item"]
        task = self.api(
            201,
            "POST",
            f"/api/episodes/{created['id']}/tasks",
            headers,
            {
                "problemId": problem["id"],
                "planEntryId": plan["id"],
                "title": "Revisar resultado ficticio",
                "ownerUserId": user["id"],
                "priority": "ROUTINE",
                "source": "HUMAN_PLAN",
                "startPending": True,
            },
        )["item"]
        self.assertEqual("PENDING", task["status"])
        self.assertEqual(2, task["version"])

        read_headers = {"Cookie": headers["Cookie"]}
        episode = self.api(200, "GET", f"/api/episodes/{created['id']}", read_headers)["item"]
        clinical = self.api(200, "GET", f"/api/episodes/{created['id']}/clinical", read_headers)
        management = self.api(200, "GET", f"/api/episodes/{created['id']}/management", read_headers)
        visit = self.api(200, "GET", f"/api/episodes/{created['id']}/composition", read_headers)
        self.assertEqual("ACTIVE", episode["status"])
        self.assertEqual("HIGH", episode["priority"])
        self.assertEqual([lab["id"]], [item["id"] for item in clinical["results"]])
        self.assertEqual("PENDING", management["tasks"][0]["status"])
        self.assertEqual("Analgesia ficticia", visit["hospitalTreatments"][0]["name"])
        self.assertEqual("Hallazgo ecográfico enteramente ficticio.", visit["imaging"][0]["report_text"])
        self.assertEqual(task["id"], visit["summary"]["action"]["openTasks"][0]["id"])
        self.assertEqual(plan["id"], visit["summary"]["action"]["humanPlans"][0]["id"])
        self.assertEqual(soap["id"], visit["evolutionDrafts"][0]["id"])
        refreshed_soap = visit["evolutionDrafts"][0]
        objective_text = refreshed_soap["content"]["sections"]["O"]["editedText"]
        plan_text = refreshed_soap["content"]["sections"]["P"]["editedText"]
        self.assertGreater(refreshed_soap["version"], soap["version"])
        self.assertIn("42.0 mg/L", objective_text)
        self.assertIn("Analgesia ficticia", objective_text)
        self.assertIn("Hallazgo ecográfico enteramente ficticio", objective_text)
        self.assertIn("Continuar observación ficticia", plan_text)

        exact_review = {
            "S": "S revisado ficticio",
            "O": "O revisado ficticio",
            "A": "A revisado ficticio",
            "P": "P revisado ficticio",
        }
        reviewed_soap = self.api(
            200,
            "PATCH",
            f"/api/evolutions/{refreshed_soap['id']}",
            headers,
            {"expectedVersion": refreshed_soap["version"], "editedTexts": exact_review},
        )["item"]
        self.api(
            201,
            "POST",
            f"/api/episodes/{created['id']}/lab-results",
            headers,
            {"analyteId": "analyte-creatinine", "valueNumeric": 1.1, "humanConfirmed": True},
        )
        protected = self.api(
            200,
            "GET",
            f"/api/episodes/{created['id']}/composition",
            read_headers,
        )["evolutionDrafts"][0]
        self.assertEqual(reviewed_soap["version"], protected["version"])
        self.assertEqual(exact_review, {
            key: protected["content"]["sections"][key]["editedText"] for key in ("S", "O", "A", "P")
        })

        episode_history = self.api(200, "GET", f"/api/episodes/{created['id']}/history", read_headers)
        encounter_history = self.api(200, "GET", f"/api/encounters/{encounter['id']}/history", read_headers)
        task_history = self.api(200, "GET", f"/api/tasks/{task['id']}/history", read_headers)
        lab_history = self.api(200, "GET", f"/api/lab-results/{lab['id']}/history", read_headers)
        image_history = self.api(200, "GET", f"/api/imaging/{image['id']}/history", read_headers)
        self.assertEqual(3, len(episode_history["revisions"]))
        self.assertEqual([3, 2, 1], [item["version"] for item in encounter_history["revisions"]])
        self.assertEqual([2, 1], [item["version"] for item in task_history["revisions"]])
        self.assertEqual([1], [item["version"] for item in lab_history["revisions"]])
        self.assertEqual([1], [item["version"] for item in image_history["revisions"]])

        self.api(200, "DELETE", "/api/session", headers, {})
        second_headers, _ = self.login()
        reopened = self.api(
            200,
            "GET",
            f"/api/episodes/{created['id']}/composition",
            {"Cookie": second_headers["Cookie"]},
        )
        self.assertEqual(task["id"], reopened["summary"]["action"]["openTasks"][0]["id"])
        self.assertEqual(reviewed_soap["id"], reopened["evolutionDrafts"][0]["id"])
        self.assertEqual(exact_review["O"], reopened["evolutionDrafts"][0]["content"]["sections"]["O"]["editedText"])

        blank = self.api(
            201,
            "POST",
            "/api/episodes",
            second_headers,
            {"displayAlias": "Caso ficticio Flujo B vacío", "fictionalConfirmed": True},
        )["item"]
        blank_clinical = self.api(
            200, "GET", f"/api/episodes/{blank['id']}/clinical", {"Cookie": second_headers["Cookie"]}
        )
        blank_management = self.api(
            200, "GET", f"/api/episodes/{blank['id']}/management", {"Cookie": second_headers["Cookie"]}
        )
        blank_visit = self.api(
            200, "GET", f"/api/episodes/{blank['id']}/composition", {"Cookie": second_headers["Cookie"]}
        )
        self.assertEqual([], blank_clinical["encounters"])
        self.assertEqual([], blank_clinical["results"])
        self.assertEqual([], blank_management["tasks"])
        self.assertEqual([], blank_visit["hospitalTreatments"])
        self.assertEqual([], blank_visit["imaging"])
        self.assertEqual([], blank_visit["evolutionDrafts"])

        with self.application.database.connect() as connection:
            self.assertEqual("ok", connection.execute("PRAGMA integrity_check").fetchone()[0])

    def test_local_server_accepts_patient_refresh_burst(self) -> None:
        headers, _ = self.login()
        with ThreadPoolExecutor(max_workers=16) as pool:
            responses = list(pool.map(lambda _: self.request("GET", "/api/episodes", headers=headers), range(32)))
        self.assertTrue(all(status == 200 for status, _, _ in responses))
        self.assertTrue(all(data["items"] == [] for _, data, _ in responses))


if __name__ == "__main__":
    unittest.main()
