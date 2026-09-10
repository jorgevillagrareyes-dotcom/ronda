from pathlib import Path
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.security import hash_password, token_digest, verify_password  # noqa: E402


class PasswordSecurityTests(unittest.TestCase):
    def test_password_round_trip_and_wrong_password(self) -> None:
        encoded = hash_password("correct-horse-battery")
        self.assertTrue(verify_password("correct-horse-battery", encoded))
        self.assertFalse(verify_password("incorrect-password", encoded))
        self.assertTrue(encoded.startswith("scrypt$"))

    def test_short_password_is_rejected(self) -> None:
        with self.assertRaisesRegex(ValueError, "12 caracteres"):
            hash_password("short")

    def test_session_tokens_are_stored_as_digests(self) -> None:
        raw = "never-store-this-token"
        digest = token_digest(raw)
        self.assertNotEqual(raw, digest)
        self.assertEqual(64, len(digest))


if __name__ == "__main__":
    unittest.main()

