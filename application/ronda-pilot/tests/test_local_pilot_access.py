from dataclasses import replace
from http.client import HTTPConnection
from pathlib import Path
import json
import sys
import tempfile
import threading
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from wardos.bootstrap import bootstrap_individual_pilot
from wardos.config import AppConfig
from wardos.server import RondaApplication, RondaHTTPServer


class LocalPilotAccessTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.config = AppConfig(ROOT, "test", "127.0.0.1", 0, Path(self.temp.name) / "synthetic.sqlite3", 1, False)
        self.app = RondaApplication(self.config)
        self.user = bootstrap_individual_pilot(self.app.database, email="direct@example.test",
            display_name="Prueba local ficticia", password="password-ficticio")
        self.server = RondaHTTPServer(("127.0.0.1", 0), self.app.handler_class())
        self.port = self.server.server_port
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown(); self.server.server_close(); self.thread.join(); self.temp.cleanup()

    def request(self, method, path, payload=None, headers=None):
        conn = HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.request(method, path, body=json.dumps(payload) if payload is not None else None,
                     headers={"Origin": f"http://127.0.0.1:{self.port}", "Content-Type": "application/json", **(headers or {})})
        response = conn.getresponse()
        result = response.status, json.loads(response.read()), dict(response.getheaders())
        conn.close()
        return result

    def enable(self):
        self.app.config = replace(self.config, local_pilot_user_id=self.user["user_id"])

    def test_disabled_by_default(self):
        self.assertFalse(self.request("GET", "/api/setup-status")[1]["localPilotAccess"])
        self.assertEqual(403, self.request("POST", "/api/session", {"localPilot": True})[0])

    def test_direct_access_keeps_identity_csrf_and_credentials(self):
        self.enable()
        with self.app.database.connect() as con:
            before = tuple(con.execute("SELECT * FROM users WHERE id=?", (self.user["user_id"],)).fetchone())
        status, data, headers = self.request("POST", "/api/session", {"localPilot": True})
        self.assertEqual(200, status)
        cookie = headers["Set-Cookie"].split(";", 1)[0]
        session = self.request("GET", "/api/session", headers={"Cookie": cookie})[1]
        self.assertEqual(self.user["user_id"], session["user"]["id"])
        self.assertTrue(session["localPilotAccess"])
        self.assertEqual(403, self.request("POST", "/api/episodes", {}, {"Cookie": cookie})[0])
        self.assertTrue(data["csrfToken"])
        with self.app.database.connect() as con:
            self.assertEqual(before, tuple(con.execute("SELECT * FROM users WHERE id=?", (self.user["user_id"],)).fetchone()))

    def test_rejects_remote_origin_and_rebinding_host(self):
        self.enable()
        self.assertEqual(403, self.request("POST", "/api/session", {"localPilot": True}, {"Origin": "https://example.test"})[0])
        self.assertEqual(403, self.request("POST", "/api/session", {"localPilot": True},
            {"Host": "example.test", "Origin": "http://example.test"})[0])

    def test_rejected_request_still_delivers_its_error_with_a_large_body(self):
        """Un rechazo temprano debe entregar el 403, no cortar la conexión.

        El servidor rechaza por origen antes de leer el cuerpo; si cierra el socket con
        datos pendientes, Windows responde RST y el cliente pierde la respuesta.
        """
        self.enable()
        payload = {"localPilot": True, "relleno": "x" * 60000}
        for _ in range(5):
            status, data, _ = self.request(
                "POST", "/api/session", payload, {"Origin": "https://example.test"}
            )
            self.assertEqual(403, status)
            self.assertIn("Origen", data["error"]["message"])

    def test_inactive_target_cannot_enter(self):
        self.enable()
        with self.app.database.transaction() as con:
            con.execute("UPDATE users SET active=0 WHERE id=?", (self.user["user_id"],))
        self.assertEqual(401, self.request("POST", "/api/session", {"localPilot": True})[0])

    def test_direct_mode_cannot_bind_public_interface(self):
        with self.assertRaises(ValueError):
            replace(self.config, host="0.0.0.0", local_pilot_user_id=self.user["user_id"])
