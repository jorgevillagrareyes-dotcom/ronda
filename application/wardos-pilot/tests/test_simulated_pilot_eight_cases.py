from pathlib import Path
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "scripts"))

from simulated_pilot_eight_cases import run_simulation  # noqa: E402


class SimulatedEightCasePilotTests(unittest.TestCase):
    def test_eight_fictional_cases_cover_multiday_workflow_without_inheritance(self) -> None:
        report = run_simulation()
        self.assertEqual(8, report["metrics"]["episodes"])
        self.assertEqual(8, report["metrics"]["patients"])
        self.assertEqual(23, report["metrics"]["encounters"])
        self.assertEqual(23, report["metrics"]["soapDrafts"])
        self.assertEqual(3, report["metrics"]["overdueTasks"])
        self.assertEqual("ok", report["checks"]["databaseIntegrity"])
        self.assertEqual("No detectada", report["checks"]["crossPatientInheritance"])
        self.assertEqual(["INDIVIDUAL", "PANEL", "PASTED_TEXT"], report["checks"]["laboratoryMethodsCovered"])
        self.assertTrue(report["checks"]["allLiveVisitsUpdated"])
        self.assertTrue(report["checks"]["allSoapDraftsOneGeneralAnalysis"])


if __name__ == "__main__":
    unittest.main()
