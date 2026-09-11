import json
import sys
import tempfile
import threading
import unittest
from dataclasses import replace
from http.client import HTTPConnection
from pathlib import Path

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
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.temp.cleanup()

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

    def test_env_file_none_starts_an_instance_that_inherits_no_configuration(self):
        """La base del piloto no debe heredar el acceso directo del censo habitual.

        Vaciar la variable en un .cmd no bastaba: al borrarla, load_env_file volvía a
        definirla desde .env. `WARDOS_ENV_FILE=none` no carga ningún archivo.
        """
        import os

        from wardos.config import load_env_file, resolve_env_file

        env_path = Path(self.temp.name) / ".env"
        env_path.write_text("WARDOS_LOCAL_PILOT_USER_ID=heredado-del-censo\n", encoding="utf-8")
        previo = os.environ.pop("WARDOS_LOCAL_PILOT_USER_ID", None)
        anterior_override = os.environ.get("WARDOS_ENV_FILE")
        try:
            os.environ["WARDOS_ENV_FILE"] = "none"
            self.assertIsNone(resolve_env_file(env_path))
            load_env_file(resolve_env_file(env_path))
            self.assertIsNone(os.environ.get("WARDOS_LOCAL_PILOT_USER_ID"))

            os.environ.pop("WARDOS_ENV_FILE")
            self.assertEqual(env_path, resolve_env_file(env_path))
            load_env_file(resolve_env_file(env_path))
            self.assertEqual("heredado-del-censo", os.environ.get("WARDOS_LOCAL_PILOT_USER_ID"))
        finally:
            os.environ.pop("WARDOS_LOCAL_PILOT_USER_ID", None)
            os.environ.pop("WARDOS_ENV_FILE", None)
            if previo is not None:
                os.environ["WARDOS_LOCAL_PILOT_USER_ID"] = previo
            if anterior_override is not None:
                os.environ["WARDOS_ENV_FILE"] = anterior_override

    def test_direct_mode_cannot_bind_public_interface(self):
        # La dirección pública está escrita a propósito: la prueba existe para comprobar
        # que se rechaza, no para usarla.
        with self.assertRaises(ValueError):
            replace(self.config, host="0.0.0.0", local_pilot_user_id=self.user["user_id"])  # noqa: S104
