import json
import sys
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot
from wardos.config import AppConfig
from wardos.server import RondaApplication


class HttpFlowTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        config = AppConfig(
            project_root=PROJECT_ROOT,
            environment="test",
            host="127.0.0.1",
            port=0,
            database_path=Path(self.tempdir.name) / "http.sqlite3",
            session_hours=1,
            cookie_secure=False,
        )
        self.application = RondaApplication(config)
        bootstrap_individual_pilot(
            self.application.database,
            email="pilot@example.test",
            display_name="Piloto",
            password="pilot-test-password",
        )
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), self.application.handler_class())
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
        all_headers = {"Origin": f"http://127.0.0.1:{self.port}", **(headers or {})}
        if payload is not None:
            all_headers["Content-Type"] = "application/json"
            all_headers["Content-Length"] = str(len(payload))
        connection.request(method, path, body=payload, headers=all_headers)
        response = connection.getresponse()
        data = json.loads(response.read().decode("utf-8"))
        result = response.status, data, dict(response.getheaders())
        connection.close()
        return result

    def login(self):
        status, data, headers = self.request(
            "POST",
            "/api/session",
            {"email": "pilot@example.test", "password": "pilot-test-password"},
        )
        self.assertEqual(200, status)
        return headers["Set-Cookie"].split(";", 1)[0], data["csrfToken"]

    def test_health_discloses_no_patient_data(self) -> None:
        status, data, headers = self.request("GET", "/api/health")
        self.assertEqual(200, status)
        self.assertEqual("synthetic-only", data["dataPolicy"])
        self.assertEqual("no-store", headers["Cache-Control"])

    def test_authenticated_blank_patient_flow(self) -> None:
        cookie, csrf = self.login()
        auth_headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        status, created, _ = self.request(
            "POST",
            "/api/episodes",
            {
                "displayAlias": "Paciente inventado",
                "ageYears": None,
                "carePathway": "ELECTIVE",
                "admissionDate": None,
                "reasonForAdmission": None,
                "location": None,
                "fictionalConfirmed": True,
            },
            auth_headers,
        )
        self.assertEqual(201, status)
        self.assertIsNone(created["item"]["reason_for_admission"])
        self.assertIsNone(created["item"]["admission_date"])

        status, census, _ = self.request("GET", "/api/episodes", headers={"Cookie": cookie})
        self.assertEqual(200, status)
        self.assertEqual(1, len(census["items"]))

    def test_mutation_without_csrf_is_rejected(self) -> None:
        cookie, _ = self.login()
        status, data, _ = self.request(
            "POST",
            "/api/episodes",
            {"displayAlias": "Caso", "carePathway": "URGENT", "fictionalConfirmed": True},
            {"Cookie": cookie},
        )
        self.assertEqual(403, status)
        self.assertIn("Token de seguridad", data["error"]["message"])

    def create_episode(self, headers, alias="Caso HTTP ficticio"):
        status, data, _ = self.request(
            "POST",
            "/api/episodes",
            {
                "displayAlias": alias,
                "ageYears": None,
                "carePathway": None,
                "admissionDate": None,
                "reasonForAdmission": None,
                "location": None,
                "fictionalConfirmed": True,
            },
            headers,
        )
        self.assertEqual(201, status)
        return data["item"]

    def test_indication_sheet_requires_session_csrf_and_respects_versions(self) -> None:
        """La hoja de indicaciones cumple el mismo contrato HTTP que el resto de la ficha."""
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, alias="Indicaciones HTTP ficticias")
        ruta = f"/api/episodes/{episode['id']}/indications"

        status, _, _ = self.request("GET", ruta)
        self.assertEqual(401, status)
        status, _, _ = self.request("PUT", ruta, {"sectionCode": "DIET", "text": "Régimen cero"}, {"Cookie": cookie})
        self.assertEqual(403, status)

        status, hoja, _ = self.request("GET", ruta, headers={"Cookie": cookie})
        self.assertEqual(200, status)
        self.assertEqual(16, len(hoja["sections"]))
        self.assertEqual([], hoja["entries"])

        status, guardada, _ = self.request("PUT", ruta, {"sectionCode": "DIET", "text": "Régimen cero"}, headers)
        self.assertEqual(200, status)
        self.assertEqual(1, guardada["item"]["version"])

        status, conflicto, _ = self.request(
            "PUT", ruta, {"sectionCode": "DIET", "text": "Régimen líquido", "expectedVersion": 99}, headers,
        )
        self.assertEqual(409, status)
        self.assertIn("cambió en otra sesión", conflicto["error"]["message"])

        status, invalida, _ = self.request("PUT", ruta, {"sectionCode": "NO_EXISTE", "text": "x"}, headers)
        self.assertEqual(400, status)
        self.assertIn("sección de indicaciones no es válida", invalida["error"]["message"])

    def test_indication_templates_follow_the_same_http_contract(self) -> None:
        """Las indicaciones tipo son material del equipo, con el contrato de siempre."""
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, alias="Plantilla HTTP ficticia")
        plantilla = {
            "name": "Apendicectomía ficticia",
            "entries": {"REST": "Reposo relativo", "DIET": "Régimen líquido"},
        }

        status, _, _ = self.request("GET", "/api/indication-templates")
        self.assertEqual(401, status)
        status, _, _ = self.request("POST", "/api/indication-templates", plantilla, {"Cookie": cookie})
        self.assertEqual(403, status)

        status, creada, _ = self.request("POST", "/api/indication-templates", plantilla, headers)
        self.assertEqual(201, status)
        template_id = creada["item"]["id"]

        status, listado, _ = self.request("GET", "/api/indication-templates", headers={"Cookie": cookie})
        self.assertEqual(200, status)
        self.assertEqual(["REST", "DIET"], [e["sectionCode"] for e in listado["items"][0]["entries"]])

        status, conflicto, _ = self.request(
            "PUT", f"/api/indication-templates/{template_id}",
            {**plantilla, "expectedVersion": 99}, headers,
        )
        self.assertEqual(409, status)
        self.assertIn("cambió en otra sesión", conflicto["error"]["message"])

        # Aplicarla a un paciente escribe solo lo vacío y declara qué respetó.
        ruta = f"/api/episodes/{episode['id']}/indications"
        self.request("PUT", ruta, {"sectionCode": "DIET", "text": "Régimen cero estricto"}, headers)
        status, aplicada, _ = self.request(
            "POST", f"{ruta}/apply-template", {"templateId": template_id}, headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(["Reposo"], aplicada["item"]["applied"])
        self.assertEqual(["Régimen"], aplicada["item"]["kept"])
        status, hoja, _ = self.request("GET", ruta, headers={"Cookie": cookie})
        regimen = next(item for item in hoja["entries"] if item["section_code"] == "DIET")
        self.assertEqual("Régimen cero estricto", regimen["text"])

        status, _, _ = self.request("DELETE", f"/api/indication-templates/{template_id}", headers=headers)
        self.assertEqual(200, status)

    def test_patient_export_carries_everything_recorded_and_is_audited(self) -> None:
        """Traspaso: el archivo es un volcado de lo registrado, no un resumen."""
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, alias="Traspaso HTTP ficticio")
        self.request("PUT", f"/api/episodes/{episode['id']}/indications",
                     {"sectionCode": "DIET", "text": "Régimen liviano"}, headers)

        status, _, _ = self.request("GET", f"/api/episodes/{episode['id']}/export")
        self.assertEqual(401, status)

        status, bundle, _ = self.request("GET", f"/api/episodes/{episode['id']}/export", headers={"Cookie": cookie})
        self.assertEqual(200, status)
        self.assertEqual("ronda-export-1", bundle["schemaVersion"])
        self.assertEqual("Solo pacientes ficticios", bundle["dataPolicy"])
        self.assertTrue({"episode", "management", "clinical", "composition", "indications", "perioperative"} <= set(bundle))
        self.assertEqual("Traspaso HTTP ficticio", bundle["episode"]["display_alias"])
        self.assertEqual("Régimen liviano", bundle["indications"]["entries"][0]["text"])

        status, actividad, _ = self.request("GET", "/api/activity", headers={"Cookie": cookie})
        self.assertEqual(200, status)
        self.assertIn("EPISODE_EXPORTED", [item["action"] for item in actividad["items"]])

    def test_importing_a_patient_over_http_creates_a_new_one_and_never_overwrites(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, alias="Traspaso completo ficticio")
        self.request("PUT", f"/api/episodes/{episode['id']}/indications",
                     {"sectionCode": "DIET", "text": "Régimen cero"}, headers)
        _status, paquete, _ = self.request("GET", f"/api/episodes/{episode['id']}/export", headers={"Cookie": cookie})

        status, _, _ = self.request("POST", "/api/episodes/import", paquete, {"Cookie": cookie})
        self.assertEqual(403, status, "Importar es una mutación: exige CSRF")

        status, resultado, _ = self.request("POST", "/api/episodes/import", paquete, headers)
        self.assertEqual(201, status)
        self.assertNotEqual(episode["id"], resultado["episode"]["id"])
        self.assertEqual("Traspaso completo ficticio", resultado["episode"]["display_alias"])
        self.assertEqual(1, resultado["imported"]["indicaciones"])
        self.assertTrue(resultado["notImported"])

        status, censo, _ = self.request("GET", "/api/episodes", headers={"Cookie": cookie})
        self.assertEqual(2, len(censo["items"]))

    def test_routes_match_by_shape_so_a_deeper_path_never_shadows_another(self) -> None:
        """El enrutado comparaba prefijo y sufijo por separado, y eso deja una puerta abierta.

        `/api/episodes/<id>/loquesea/indications` empieza por «/api/episodes/» y termina en
        «/indications»: entraba en una rama que no le tocaba. Hoy la comparación exige la
        forma completa —mismo número de segmentos, literales en su sitio— y un camino con
        un segmento de más ya no corresponde a ninguna ruta.
        """
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, alias="Forma de ruta ficticia")

        # La ruta real responde.
        status, _, _ = self.request("GET", f"/api/episodes/{episode['id']}/indications", headers={"Cookie": cookie})
        self.assertEqual(200, status)

        # Con un segmento de más deja de corresponder: cae al servidor de estáticos, que
        # devuelve la aplicación, nunca los datos de otro paciente ni un error de servidor.
        for intruso in (
            f"/api/episodes/{episode['id']}/loquesea/indications",
            f"/api/episodes/{episode['id']}/x/composition",
            "/api/episodes/uno/dos/round-sheet",
        ):
            conexion = HTTPConnection("127.0.0.1", self.port, timeout=3)
            conexion.request("GET", intruso, headers={"Cookie": cookie, "Origin": f"http://127.0.0.1:{self.port}"})
            respuesta = conexion.getresponse()
            cuerpo = respuesta.read().decode("utf-8")
            tipo = respuesta.getheader("Content-Type", "")
            conexion.close()
            self.assertEqual(200, respuesta.status, msg=intruso)
            self.assertNotIn("application/json", tipo, msg=intruso)
            self.assertNotIn("display_alias", cuerpo, msg=intruso)

    def test_repeated_wrong_passwords_lock_the_account_for_a_while(self) -> None:
        """Sin límite, probar contraseñas contra la base local era gratis.

        El mensaje del bloqueo no dice si el correo existe: eso sería un oráculo de
        usuarios. Y entrar bien borra la cuenta, porque el bloqueo castiga fallos seguidos.
        """
        for _ in range(4):
            status, _, _ = self.request(
                "POST", "/api/session",
                {"email": "pilot@example.test", "password": "contraseña-equivocada"},
            )
            self.assertEqual(401, status)
        # El quinto fallo bloquea.
        status, _, _ = self.request(
            "POST", "/api/session",
            {"email": "pilot@example.test", "password": "contraseña-equivocada"},
        )
        self.assertEqual(401, status)
        status, bloqueo, _ = self.request(
            "POST", "/api/session",
            {"email": "pilot@example.test", "password": "pilot-test-password"},
        )
        self.assertEqual(429, status)
        self.assertIn("Demasiados intentos", bloqueo["error"]["message"])
        self.assertNotIn("no existe", bloqueo["error"]["message"].lower())

    def test_login_success_clears_previous_failures(self) -> None:
        for _ in range(3):
            self.request("POST", "/api/session", {"email": "pilot@example.test", "password": "mala"})
        status, _, _ = self.request(
            "POST", "/api/session", {"email": "pilot@example.test", "password": "pilot-test-password"},
        )
        self.assertEqual(200, status)
        # Tres fallos más no bloquean, porque la cuenta se reinició al entrar bien.
        for _ in range(3):
            self.request("POST", "/api/session", {"email": "pilot@example.test", "password": "mala"})
        status, _, _ = self.request(
            "POST", "/api/session", {"email": "pilot@example.test", "password": "pilot-test-password"},
        )
        self.assertEqual(200, status)

    def test_i1_edit_transition_history_filter_and_conflict_contract(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        created = self.create_episode(headers, "Caso filtrable HTTP")
        self.assertEqual("DRAFT", created["status"])
        self.assertGreater(created["missing_count"], 0)

        status, edited, _ = self.request(
            "PATCH",
            f"/api/episodes/{created['id']}",
            {
                "expectedVersion": 1,
                "carePathway": "URGENT",
                "reasonForAdmission": "Apendicitis ficticia para prueba",
                "absenceStates": {"age_years": "UNKNOWN"},
                "changeReason": "Completar ingreso simulado",
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(2, edited["item"]["version"])

        status, conflict, _ = self.request(
            "PATCH",
            f"/api/episodes/{created['id']}",
            {
                "expectedVersion": 1,
                "location": "No debe guardarse",
                "changeReason": "Copia desactualizada",
            },
            headers,
        )
        self.assertEqual(409, status)
        self.assertIn("versión", conflict["error"]["message"])

        status, invalid, _ = self.request(
            "POST",
            f"/api/episodes/{created['id']}/transitions",
            {
                "expectedVersion": 2,
                "targetStatus": "DISCHARGED",
                "reason": "Transición inválida desde borrador",
            },
            headers,
        )
        self.assertEqual(400, status)
        self.assertIn("No se permite", invalid["error"]["message"])

        status, activated, _ = self.request(
            "POST",
            f"/api/episodes/{created['id']}/transitions",
            {
                "expectedVersion": 2,
                "targetStatus": "ACTIVE",
                "reason": "Ingreso simulado revisado",
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual("ACTIVE", activated["item"]["status"])

        status, census, _ = self.request(
            "GET",
            "/api/episodes?q=apendicitis&status=ACTIVE&carePathway=URGENT",
            headers={"Cookie": cookie},
        )
        self.assertEqual(200, status)
        self.assertEqual([created["id"]], [item["id"] for item in census["items"]])

        status, history, _ = self.request(
            "GET",
            f"/api/episodes/{created['id']}/history",
            headers={"Cookie": cookie},
        )
        self.assertEqual(200, status)
        self.assertEqual(3, len(history["revisions"]))
        self.assertEqual(2, len(history["transitions"]))

    def test_imaging_draft_put_recovery_confirmation_and_history_http_flow(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        created = self.create_episode(headers, "Caso estudio HTTP ficticio")
        draft_payload = {
            "expectedVersion": 0,
            "studyType": "Ecografía ficticia",
            "studyDatetime": "2026-08-11T09:00",
            "workflowStatus": "RESULT_AVAILABLE",
            "resultText": "Resultado ecográfico ficticio.",
            "relevantFinding": True,
        }
        status, draft, _ = self.request(
            "PUT", f"/api/episodes/{created['id']}/imaging-draft", draft_payload, headers
        )
        self.assertEqual(200, status)
        self.assertEqual(1, draft["item"]["version"])

        status, composition, _ = self.request(
            "GET", f"/api/episodes/{created['id']}/composition", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual("Ecografía ficticia", composition["imagingDraft"]["content"]["studyType"])

        confirmed_payload = dict(draft_payload)
        confirmed_payload.pop("expectedVersion")
        status, confirmed, _ = self.request(
            "POST", f"/api/episodes/{created['id']}/imaging", confirmed_payload, headers
        )
        self.assertEqual(201, status)
        imaging = confirmed["item"]
        self.assertEqual("RESULT_AVAILABLE", imaging["workflow_status"])

        status, corrected, _ = self.request(
            "PATCH",
            f"/api/imaging/{imaging['id']}",
            {
                "expectedVersion": imaging["version"],
                "studyType": "Ecografía abdominal ficticia",
                "studyDatetime": "2026-08-11T09:00",
                "workflowStatus": "RESULT_AVAILABLE",
                "resultText": "Resultado ecográfico ficticio corregido.",
                "relevantFinding": False,
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(2, corrected["item"]["version"])

        status, history, _ = self.request(
            "GET", f"/api/imaging/{imaging['id']}/history", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual([2, 1], [item["version"] for item in history["revisions"]])

        status, composition, _ = self.request(
            "GET", f"/api/episodes/{created['id']}/composition", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertIsNone(composition["imagingDraft"])

    def test_hospital_treatment_http_flow_is_versioned_and_returned_in_composition(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, "Caso tratamiento HTTP ficticio")
        status, created, _ = self.request(
            "POST",
            f"/api/episodes/{episode['id']}/hospital-treatments",
            {
                "name": "Analgesia HTTP ficticia",
                "dose": "1 g",
                "route": "intravenosa",
                "frequency": "cada 8 horas",
            },
            headers,
        )
        self.assertEqual(201, status)
        treatment = created["item"]
        self.assertEqual("ACTIVE", treatment["status"])

        status, composition, _ = self.request(
            "GET", f"/api/episodes/{episode['id']}/composition", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual("Analgesia HTTP ficticia", composition["hospitalTreatments"][0]["name"])

        status, updated, _ = self.request(
            "PATCH",
            f"/api/hospital-treatments/{treatment['id']}",
            {"expectedVersion": treatment["version"], "status": "COMPLETED"},
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(2, updated["item"]["version"])
        self.assertEqual("COMPLETED", updated["item"]["status"])
        self.assertIsNotNone(updated["item"]["ended_at"])

    def test_refined_treatment_http_flow_covers_duplicate_pause_condition_and_reconciliation(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, "Caso tratamiento refinado HTTP ficticio")
        payload = {
            "name": "Analgesico HTTP fictício",
            "dose": "1 unidad ficticia",
            "frequency": "cada 8 horas",
            "route": "intravenosa",
            "treatmentKind": "MEDICATION",
            "categoryCode": "ANALGESIA",
            "isConditional": True,
            "conditionText": "Administrar ante condición ficticia escrita",
        }
        status, created, _ = self.request(
            "POST", f"/api/episodes/{episode['id']}/hospital-treatments", payload, headers
        )
        self.assertEqual(201, status)
        treatment = created["item"]
        self.assertEqual("ANALGESIA", treatment["category_code"])
        self.assertEqual(1, treatment["is_conditional"])

        duplicate_payload = {**payload, "name": "ANALGESICO HTTP FICTICIO"}
        status, duplicate, _ = self.request(
            "POST", f"/api/episodes/{episode['id']}/hospital-treatments",
            duplicate_payload, headers,
        )
        self.assertEqual(409, status)
        self.assertEqual("POSSIBLE_TREATMENT_DUPLICATE", duplicate["error"]["code"])
        self.assertEqual(treatment["id"], duplicate["possibleDuplicates"][0]["id"])

        status, paused_response, _ = self.request(
            "POST", f"/api/hospital-treatments/{treatment['id']}/suspend",
            {
                "expectedVersion": treatment["version"],
                "reason": "Suspensión HTTP ficticia",
                "suspendedAt": "2026-08-28T11:00:00-04:00",
            },
            headers,
        )
        self.assertEqual(200, status)
        paused = paused_response["item"]
        self.assertEqual("TEMPORARILY_PAUSED", paused["effective_status"])

        status, resumed_response, _ = self.request(
            "POST", f"/api/hospital-treatments/{treatment['id']}/resume",
            {
                "expectedVersion": paused["version"],
                "resumedAt": "2026-08-28T15:00:00-04:00",
                "resumeNote": "Reanudación HTTP ficticia",
            },
            headers,
        )
        self.assertEqual(200, status)
        resumed = resumed_response["item"]
        self.assertEqual("ACTIVE", resumed["effective_status"])

        status, treatment_history, _ = self.request(
            "GET", f"/api/hospital-treatments/{treatment['id']}/history",
            headers={"Cookie": cookie},
        )
        self.assertEqual(200, status)
        self.assertEqual([3, 2, 1], [item["version"] for item in treatment_history["revisions"]])

        status, reconciliation_response, _ = self.request(
            "POST", f"/api/episodes/{episode['id']}/medication-reconciliations",
            {
                "medicationName": "Medicamento habitual HTTP ficticio",
                "homeDose": "dosis habitual ficticia",
                "decision": "CONTINUED",
                "linkedTreatmentId": treatment["id"],
            },
            headers,
        )
        self.assertEqual(201, status)
        reconciliation = reconciliation_response["item"]
        self.assertEqual(treatment["id"], reconciliation["linked_treatment_id"])

        status, reconciliation_update, _ = self.request(
            "PATCH", f"/api/medication-reconciliations/{reconciliation['id']}",
            {
                "expectedVersion": reconciliation["version"],
                "decision": "TEMPORARILY_HELD",
                "decisionReason": "Motivo HTTP ficticio",
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(2, reconciliation_update["item"]["version"])

        status, reconciliation_history, _ = self.request(
            "GET", f"/api/medication-reconciliations/{reconciliation['id']}/history",
            headers={"Cookie": cookie},
        )
        self.assertEqual(200, status)
        self.assertEqual([2, 1], [item["version"] for item in reconciliation_history["revisions"]])

        status, composition, _ = self.request(
            "GET", f"/api/episodes/{episode['id']}/composition",
            headers={"Cookie": cookie},
        )
        self.assertEqual(200, status)
        self.assertEqual("ANALGESIA", composition["hospitalTreatments"][0]["category_code"])
        self.assertEqual("TEMPORARILY_HELD", composition["medicationReconciliations"][0]["decision"])
        self.assertFalse(composition["treatmentContracts"]["deducedFromPlan"])

    def test_perioperative_http_flow_is_progressive_versioned_and_scoped(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        created = self.create_episode(headers, "Caso perioperatorio HTTP ficticio")

        status, empty, _ = self.request(
            "GET", f"/api/episodes/{created['id']}/perioperative", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual([], empty["items"])
        self.assertFalse(empty["contracts"]["officialChecklistReplaced"])
        self.assertFalse(empty["contracts"]["consentOrAuthorizationGranted"])

        status, missing_csrf, _ = self.request(
            "POST",
            f"/api/episodes/{created['id']}/perioperative",
            {"plannedProcedure": "Procedimiento ficticio por HTTP"},
            {"Cookie": cookie},
        )
        self.assertEqual(403, status)
        self.assertIn("Token de seguridad", missing_csrf["error"]["message"])

        status, created_record, _ = self.request(
            "POST",
            f"/api/episodes/{created['id']}/perioperative",
            {
                "plannedProcedure": "Procedimiento ficticio por HTTP",
                "indication": "Indicación completamente ficticia",
            },
            headers,
        )
        self.assertEqual(201, status)
        record = created_record["item"]
        self.assertEqual("PLANNED", record["status"])
        self.assertIsNone(record["consent_status"])

        status, ready_response, _ = self.request(
            "PATCH",
            f"/api/perioperative/{record['id']}",
            {
                "expectedVersion": record["version"],
                "status": "READY",
                "urgency": "EXPEDITED",
                "scheduledAt": "2026-08-29T08:30:00-04:00",
                "consentStatus": "REPORTED_COMPLETE",
                "anesthesiaAssessmentStatus": "PENDING",
                "readinessBlockers": "Evaluación anestésica informada como pendiente",
                "nextMilestone": "Revisar preparación ficticia",
            },
            headers,
        )
        self.assertEqual(200, status)
        ready = ready_response["item"]
        self.assertEqual(2, ready["version"])
        self.assertEqual("READY", ready["status"])

        status, conflict, _ = self.request(
            "PATCH",
            f"/api/perioperative/{record['id']}",
            {"expectedVersion": 1, "nextMilestone": "Cambio obsoleto"},
            headers,
        )
        self.assertEqual(409, status)
        self.assertIn("cambió", conflict["error"]["message"])

        status, history, _ = self.request(
            "GET", f"/api/perioperative/{record['id']}/history", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual([1, 2], [item["version"] for item in history["revisions"]])

        status, bundle, _ = self.request(
            "GET", f"/api/episodes/{created['id']}/perioperative", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual(record["id"], bundle["items"][0]["id"])
        self.assertEqual("PREOPERATIVE", bundle["items"][0]["phase"])

    def test_three_level_priority_needs_no_reason_and_can_order_census(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        low = self.create_episode(headers, "A caso prioridad baja")
        high = self.create_episode(headers, "Z caso prioridad alta")
        for episode, priority in ((low, "LOW"), (high, "HIGH")):
            status, prioritized, _ = self.request(
                "PATCH",
                f"/api/episodes/{episode['id']}/priority",
                {"expectedPriorityVersion": 0, "priority": priority},
                headers,
            )
            self.assertEqual(200, status)
            self.assertEqual(priority, prioritized["item"]["priority"])
            self.assertIsNone(prioritized["item"]["priority_reason"])

        status, census, _ = self.request(
            "GET", "/api/episodes?sort=PRIORITY", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual([high["id"], low["id"]], [item["id"] for item in census["items"]])

        status, census, _ = self.request(
            "GET", "/api/episodes?sort=NAME", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual([low["id"], high["id"]], [item["id"] for item in census["items"]])

    def test_server_checks_membership_capability(self) -> None:
        cookie, _ = self.login()
        with self.application.database.transaction() as connection:
            connection.execute(
                "UPDATE team_memberships SET capabilities_json = '[\"episode:create\"]'"
            )
        status, data, _ = self.request(
            "GET", "/api/episodes", headers={"Cookie": cookie}
        )
        self.assertEqual(403, status)
        self.assertIn("no permite", data["error"]["message"])

    def test_i2_problem_plan_task_and_visit_summary_http_flow(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        created = self.create_episode(headers, "Caso I2 HTTP ficticio")
        status, session, _ = self.request("GET", "/api/session", headers={"Cookie": cookie})
        self.assertEqual(200, status)
        user_id = session["user"]["id"]

        status, problem_data, _ = self.request(
            "POST",
            f"/api/episodes/{created['id']}/problems",
            {
                "title": "Problema quirúrgico ficticio",
                "problemType": "PRIMARY",
                "currentSummary": "Evaluación humana ficticia",
            },
            headers,
        )
        self.assertEqual(201, status)
        problem = problem_data["item"]

        status, problem_active, _ = self.request(
            "POST",
            f"/api/problems/{problem['id']}/transitions",
            {
                "expectedVersion": 1,
                "targetStatus": "ACTIVE",
                "changeReason": "Problema ficticio confirmado por usuario",
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual("ACTIVE", problem_active["item"]["status"])

        status, objective_data, _ = self.request(
            "POST",
            f"/api/episodes/{created['id']}/objectives",
            {
                "problemId": problem["id"],
                "formulation": "Resolver decisión ficticia",
                "observableCriteria": "Decisión humana registrada",
            },
            headers,
        )
        self.assertEqual(201, status)
        self.assertEqual("PROPOSED", objective_data["item"]["state"])

        status, plan_data, _ = self.request(
            "POST",
            f"/api/episodes/{created['id']}/plans",
            {
                "problemId": problem["id"],
                "text": "Revisar resultado ficticio y decidir conducta",
                "actionType": "DIAGNOSTIC",
            },
            headers,
        )
        self.assertEqual(201, status)
        plan = plan_data["item"]

        status, task_data, _ = self.request(
            "POST",
            f"/api/episodes/{created['id']}/tasks",
            {
                "problemId": problem["id"],
                "planEntryId": plan["id"],
                "title": "Revisar resultado ficticio",
                "priority": "HIGH",
                "priorityReason": "Puede cambiar el plan ficticio",
                "source": "HUMAN_PLAN",
            },
            headers,
        )
        self.assertEqual(201, status)
        task = task_data["item"]
        self.assertIsNone(task["owner_user_id"])

        status, task_updated, _ = self.request(
            "PATCH",
            f"/api/tasks/{task['id']}",
            {
                "expectedVersion": 1,
                "ownerUserId": user_id,
                "changeReason": "Asignar responsable ficticio",
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(2, task_updated["item"]["version"])

        status, conflict, _ = self.request(
            "PATCH",
            f"/api/tasks/{task['id']}",
            {
                "expectedVersion": 1,
                "description": "Sobrescritura que no debe guardarse",
                "changeReason": "Copia obsoleta",
            },
            headers,
        )
        self.assertEqual(409, status)
        self.assertIn("cambió", conflict["error"]["message"])

        status, task_pending, _ = self.request(
            "POST",
            f"/api/tasks/{task['id']}/transitions",
            {
                "expectedVersion": 2,
                "targetStatus": "PENDING",
                "reason": "Tarea confirmada por usuario",
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual("PENDING", task_pending["item"]["status"])

        status, management, _ = self.request(
            "GET",
            f"/api/episodes/{created['id']}/management",
            headers={"Cookie": cookie},
        )
        self.assertEqual(200, status)
        self.assertEqual(1, management["counts"]["activeProblems"])
        self.assertEqual(1, management["counts"]["openTasks"])
        self.assertEqual("NOT_RECORDED", management["visitSummary"]["resultsAndTrends"]["state"])

        status, center, _ = self.request(
            "GET", "/api/tasks?view=CRITICAL", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual(0, len(center["items"]))
        self.assertEqual(1, center["counters"]["open_count"])

        status, history, _ = self.request(
            "GET", f"/api/tasks/{task['id']}/history", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual(3, len(history["revisions"]))

    def test_i2_capabilities_are_enforced_independently(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, "Caso permisos I2 ficticio")
        with self.application.database.transaction() as connection:
            connection.execute(
                """
                UPDATE team_memberships
                SET capabilities_json = '["episode:read","episode:create","episode:update","management:read"]'
                """
            )
        status, data, _ = self.request(
            "POST",
            f"/api/episodes/{episode['id']}/tasks",
            {"title": "Tarea prohibida"},
            headers,
        )
        self.assertEqual(403, status)
        self.assertIn("no permite", data["error"]["message"])

        status, management, _ = self.request(
            "GET",
            f"/api/episodes/{episode['id']}/management",
            headers={"Cookie": cookie},
        )
        self.assertEqual(200, status)
        self.assertEqual(0, management["counts"]["openTasks"])

        with self.application.database.transaction() as connection:
            connection.execute(
                "UPDATE team_memberships SET capabilities_json = ?",
                (json.dumps(["episode:read"]),),
            )
        status, data, _ = self.request(
            "GET",
            f"/api/episodes/{episode['id']}/management",
            headers={"Cookie": cookie},
        )
        self.assertEqual(403, status)
        self.assertIn("no permite", data["error"]["message"])

    def test_i3_encounter_versioning_and_explicit_lab_confirmation_http_flow(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, "Caso I3 HTTP ficticio")

        status, initial, _ = self.request(
            "GET", f"/api/episodes/{episode['id']}/clinical", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual([], initial["encounters"])
        self.assertTrue(initial["contracts"]["previousExamNeverPrefilled"])
        self.assertFalse(initial["contracts"]["automaticClinicalTrendAssessment"])
        self.assertGreater(len(initial["analytes"]), 10)
        self.assertGreater(len(initial["panelTemplates"]), 2)

        status, created, _ = self.request(
            "POST",
            f"/api/episodes/{episode['id']}/encounters",
            {
                "encounterType": "DAILY",
                "periodStart": "2026-08-10T08:00:00-04:00",
                "periodEnd": "2026-08-10T10:00:00-04:00",
            },
            headers,
        )
        self.assertEqual(201, status)
        encounter = created["item"]
        self.assertEqual({}, encounter["components"])

        components = {
            "SUBJECTIVE": {
                "state": "RECORDED",
                "content": {"narrative": {"state": "RECORDED", "value": "Relato HTTP ficticio"}},
            },
            "PHYSICAL_EXAM": {
                "state": "NOT_EVALUATED",
                "content": {"systems": {"general": {"state": "NOT_EVALUATED", "value": None}}},
            },
        }
        status, saved, _ = self.request(
            "PATCH",
            f"/api/encounters/{encounter['id']}",
            {"expectedVersion": 1, "components": components},
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(2, saved["item"]["version"])

        status, confirmed, _ = self.request(
            "POST",
            f"/api/encounters/{encounter['id']}/confirm",
            {"expectedVersion": 2},
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual("CONFIRMED", confirmed["item"]["status"])
        self.assertEqual(encounter["id"], confirmed["evolutionDraft"]["encounter_id"])
        self.assertEqual("COMPLETE", confirmed["evolutionDraft"]["format"])

        corrected_components = {
            **components,
            "SUBJECTIVE": {
                "state": "RECORDED",
                "content": {"narrative": {"state": "RECORDED", "value": "Relato HTTP ficticio corregido"}},
            },
        }
        status, corrected, _ = self.request(
            "POST",
            f"/api/encounters/{encounter['id']}/correct",
            {
                "expectedVersion": confirmed["item"]["version"],
                "correctionReason": "Corregir relato de prueba",
                "components": corrected_components,
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual("CORRECTED", corrected["item"]["status"])
        self.assertEqual(encounter["id"], corrected["evolutionDraft"]["encounter_id"])
        self.assertNotEqual(confirmed["evolutionDraft"]["id"], corrected["evolutionDraft"]["id"])

        status, history, _ = self.request(
            "GET", f"/api/encounters/{encounter['id']}/history", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual([4, 3, 2, 1], [item["version"] for item in history["revisions"]])

        for index, value in enumerate((100, 70)):
            status, result, _ = self.request(
                "POST",
                f"/api/episodes/{episode['id']}/lab-results",
                {
                    "analyteId": "analyte-crp",
                    "valueNumeric": value,
                    "unit": "mg/L",
                    "sampleDatetime": f"2026-08-{8 + index:02d}T08:00:00-04:00",
                    "humanConfirmed": True,
                },
                headers,
            )
            self.assertEqual(201, status)
            self.assertEqual("REVIEWED", result["item"]["status"])

        status, extraction, _ = self.request(
            "POST",
            f"/api/episodes/{episode['id']}/lab-text-drafts",
            {"rawText": "PCR: 120 mg/L\nlínea ambigua que no debe adivinarse"},
            headers,
        )
        self.assertEqual(201, status)
        draft = extraction["item"]
        self.assertEqual(1, len(draft["proposed"]))
        self.assertEqual(1, len(draft["unrecognized"]))

        status, before_confirmation, _ = self.request(
            "GET", f"/api/episodes/{episode['id']}/clinical", headers={"Cookie": cookie}
        )
        self.assertEqual(2, len(before_confirmation["results"]))
        self.assertEqual(1, len(before_confirmation["textDrafts"]))

        status, confirmed_text, _ = self.request(
            "POST",
            f"/api/lab-text-drafts/{draft['id']}/confirm",
            {
                "expectedVersion": draft["version"],
                "confirmedIndexes": [0],
                "sampleDatetime": "2026-08-10T08:00:00-04:00",
                "humanConfirmed": True,
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(1, len(confirmed_text["results"]))

        status, final, _ = self.request(
            "GET", f"/api/episodes/{episode['id']}/clinical", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual(3, len(final["results"]))
        crp = next(item for item in final["trends"] if item["analyteId"] == "analyte-crp")
        self.assertEqual(50.0, crp["points"][-1]["delta"])
        self.assertIsNone(crp["automaticClinicalAssessment"])

        newest = final["results"][0]
        status, corrected_lab, _ = self.request(
            "PATCH",
            f"/api/lab-results/{newest['id']}",
            {
                "expectedVersion": newest["version"],
                "valueNumeric": 125,
                "unit": "mg/L",
                "correctionReason": "Corregir transcripción de prueba",
            },
            headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(2, corrected_lab["item"]["version"])
        status, lab_history, _ = self.request(
            "GET", f"/api/lab-results/{newest['id']}/history", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertEqual([2, 1], [item["version"] for item in lab_history["revisions"]])
        self.assertEqual(120.0, lab_history["revisions"][-1]["snapshot"]["value_numeric"])

    def test_encounter_defaults_to_current_moment_and_soap_edit_buffer_round_trip(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, "Caso recuperación SOAP HTTP")
        status, created, _ = self.request(
            "POST", f"/api/episodes/{episode['id']}/encounters", {"encounterType": "DAILY"}, headers,
        )
        self.assertEqual(201, status)
        encounter = created["item"]
        self.assertEqual(encounter["period_start"], encounter["period_end"])
        components = {"SUBJECTIVE": {"state": "RECORDED", "content": {"narrative": {"state": "RECORDED", "value": "Caso ficticio estable"}}}}
        status, saved, _ = self.request(
            "PATCH", f"/api/encounters/{encounter['id']}", {"expectedVersion": 1, "components": components}, headers,
        )
        self.assertEqual(200, status)
        status, confirmed, _ = self.request(
            "POST", f"/api/encounters/{encounter['id']}/confirm", {"expectedVersion": saved["item"]["version"]}, headers,
        )
        self.assertEqual(200, status)
        draft = confirmed["evolutionDraft"]
        exact = {"S": " S exacto ", "O": "O exacto", "A": "A exacto", "P": "P exacto"}
        status, buffered, _ = self.request(
            "PUT", f"/api/evolutions/{draft['id']}/edit-buffer",
            {"expectedVersion": 0, "draftVersion": draft["version"], "editedTexts": exact}, headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(exact, buffered["item"]["editedTexts"])
        status, composition, _ = self.request(
            "GET", f"/api/episodes/{episode['id']}/composition", headers={"Cookie": cookie},
        )
        self.assertEqual(200, status)
        recovered = next(item for item in composition["evolutionDrafts"] if item["id"] == draft["id"])
        self.assertEqual(exact, recovered["editBuffer"]["editedTexts"])
        status, persisted, _ = self.request(
            "PATCH", f"/api/evolutions/{draft['id']}", {"expectedVersion": draft["version"], "editedTexts": exact}, headers,
        )
        self.assertEqual(200, status)
        self.assertEqual(" S exacto ", persisted["item"]["content"]["sections"]["S"]["editedText"])


    def test_i5_conflict_response_identifies_last_change_actor_and_time(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        status, created, _ = self.request(
            "POST", "/api/episodes",
            {"displayAlias": "Conflicto I5 ficticio", "fictionalConfirmed": True},
            headers,
        )
        self.assertEqual(201, status)
        episode = created["item"]
        status, problem_data, _ = self.request(
            "POST", f"/api/episodes/{episode['id']}/problems",
            {"title": "Problema ficticio concurrente", "problemType": "PRIMARY"}, headers,
        )
        self.assertEqual(201, status)
        problem = problem_data["item"]
        status, _, _ = self.request(
            "PATCH", f"/api/problems/{problem['id']}",
            {"expectedVersion": 1, "currentSummary": "Cambio válido ficticio", "changeReason": "Primera edición válida"}, headers,
        )
        self.assertEqual(200, status)
        status, conflict, _ = self.request(
            "PATCH", f"/api/problems/{problem['id']}",
            {"expectedVersion": 1, "currentSummary": "No debe persistir", "changeReason": "Edición desde copia obsoleta"}, headers,
        )
        self.assertEqual(409, status)
        message = conflict["error"]["message"]
        self.assertIn("CLINICAL_PROBLEM_UPDATED", message)
        self.assertIn("Piloto", message)
        self.assertIn("T", message)

    def test_i6_printable_round_sheet_is_authenticated_versioned_and_not_cached(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        status, created, _ = self.request(
            "POST", "/api/episodes",
            {"displayAlias": "Hoja I6 ficticia", "fictionalConfirmed": True}, headers,
        )
        self.assertEqual(201, status)
        episode_id = created["item"]["id"]
        connection = HTTPConnection("127.0.0.1", self.port, timeout=3)
        connection.request("GET", f"/api/episodes/{episode_id}/round-sheet", headers={"Cookie": cookie})
        response = connection.getresponse()
        document = response.read().decode("utf-8")
        response_headers = dict(response.getheaders())
        connection.close()
        self.assertEqual(200, response.status)
        self.assertIn("text/html", response_headers["Content-Type"])
        self.assertEqual("no-store", response_headers["Cache-Control"])
        self.assertIn("Ronda 0.9.0 · episodio v1", document)
        self.assertIn("Hoja I6 ficticia", document)
        self.assertGreaterEqual(document.count("Sin registrar"), 8)

    def test_i7_evidence_http_is_disabled_by_default_and_withholds_when_essential_data_is_missing(self) -> None:
        cookie, csrf = self.login()
        headers = {"Cookie": cookie, "X-CSRF-Token": csrf}
        episode = self.create_episode(headers, "Caso evidencia HTTP ficticio")

        status, bundle, _ = self.request(
            "GET", f"/api/episodes/{episode['id']}/evidence", headers={"Cookie": cookie}
        )
        self.assertEqual(200, status)
        self.assertFalse(bundle["setting"]["enabled"])
        self.assertEqual("0.3", bundle["library"][0]["cardVersion"])

        status, disabled, _ = self.request(
            "POST", f"/api/episodes/{episode['id']}/evidence/evaluate", {}, headers
        )
        self.assertEqual(200, status)
        self.assertEqual("LIBRARY_DISABLED", disabled["status"])
        self.assertIsNone(disabled["suggestion"])

        status, setting, _ = self.request(
            "PATCH", "/api/evidence/settings",
            {"enabled": True, "expectedVersion": 0}, headers,
        )
        self.assertEqual(200, status)
        self.assertTrue(setting["item"]["enabled"])

        status, problem_data, _ = self.request(
            "POST", f"/api/episodes/{episode['id']}/problems",
            {"title": "Apendicitis aguda ficticia", "problemType": "PRIMARY"}, headers,
        )
        self.assertEqual(201, status)
        problem = problem_data["item"]
        status, _, _ = self.request(
            "POST", f"/api/problems/{problem['id']}/transitions",
            {"expectedVersion": 1, "targetStatus": "ACTIVE", "changeReason": "Confirmación ficticia HTTP"}, headers,
        )
        self.assertEqual(200, status)

        status, withheld, _ = self.request(
            "POST", f"/api/episodes/{episode['id']}/evidence/evaluate", {}, headers
        )
        self.assertEqual(200, status)
        self.assertEqual("WITHHELD_MISSING_DATA", withheld["status"])
        self.assertIsNone(withheld["suggestion"])
        self.assertIsNone(withheld["withheld"]["recommendation"])
        keys = {item["key"] for item in withheld["withheld"]["missingData"] if item["required"]}
        self.assertEqual({"confirmed_current_encounter", "human_plan"}, keys)


class FirstRunSetupTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        config = AppConfig(
            project_root=PROJECT_ROOT,
            environment="test",
            host="127.0.0.1",
            port=0,
            database_path=Path(self.tempdir.name) / "setup.sqlite3",
            session_hours=1,
            cookie_secure=False,
        )
        self.application = RondaApplication(config)
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), self.application.handler_class())
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.port = self.server.server_address[1]

    def tearDown(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        self.tempdir.cleanup()

    def request(self, method: str, path: str, body=None):
        connection = HTTPConnection("127.0.0.1", self.port, timeout=3)
        payload = json.dumps(body).encode("utf-8") if body is not None else None
        headers = {"Origin": f"http://127.0.0.1:{self.port}"}
        if payload is not None:
            headers.update({"Content-Type": "application/json", "Content-Length": str(len(payload))})
        connection.request(method, path, body=payload, headers=headers)
        response = connection.getresponse()
        data = json.loads(response.read().decode("utf-8"))
        result = response.status, data
        connection.close()
        return result

    def test_first_run_can_be_configured_once_from_the_web(self) -> None:
        status, data = self.request("GET", "/api/setup-status")
        self.assertEqual(200, status)
        self.assertTrue(data["setupRequired"])

        status, data = self.request(
            "POST",
            "/api/setup",
            {
                "displayName": "Usuario inicial",
                "email": "initial@example.test",
                "password": "initial-test-password",
                "acknowledgeSynthetic": True,
            },
        )
        self.assertEqual(201, status)
        self.assertTrue(data["configured"])

        status, data = self.request("GET", "/api/setup-status")
        self.assertFalse(data["setupRequired"])

        status, _ = self.request(
            "POST",
            "/api/setup",
            {
                "displayName": "Segundo usuario",
                "email": "second@example.test",
                "password": "second-test-password",
                "acknowledgeSynthetic": True,
            },
        )
        self.assertEqual(409, status)

    def test_setup_requires_synthetic_data_acknowledgement(self) -> None:
        status, data = self.request(
            "POST",
            "/api/setup",
            {
                "displayName": "Usuario inicial",
                "email": "initial@example.test",
                "password": "initial-test-password",
                "acknowledgeSynthetic": False,
            },
        )
        self.assertEqual(400, status)
        self.assertIn("pacientes ficticios", data["error"]["message"])

if __name__ == "__main__":
    unittest.main()
