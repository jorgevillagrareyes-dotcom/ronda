from __future__ import annotations

from datetime import datetime, timezone
import argparse
from contextlib import closing
import hashlib
import json
from pathlib import Path
import shutil
import sqlite3
import tempfile


PROJECT_ROOT = Path(__file__).resolve().parents[1]


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def inventory(connection: sqlite3.Connection) -> dict[str, int]:
    tables = [row[0] for row in connection.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    ).fetchall()]
    return {table: connection.execute(f'SELECT COUNT(*) FROM "{table}"').fetchone()[0] for table in tables}


def main() -> None:
    parser = argparse.ArgumentParser(description="Ensayo no destructivo de respaldo y restauración Ronda")
    parser.add_argument("--database", type=Path, default=PROJECT_ROOT / "data" / "wardos.sqlite3")
    parser.add_argument("--report", type=Path, default=PROJECT_ROOT / "data" / "backup-restore-drill-20260810.json")
    parser.add_argument(
        "--out", type=Path, default=None,
        help="Carpeta o archivo donde dejar la copia verificada. Sin esto el ensayo "
             "comprueba que el respaldo funciona pero no conserva ninguna copia.",
    )
    args = parser.parse_args()
    source_path = args.database.resolve()
    if not source_path.is_file():
        raise SystemExit(f"Base no encontrada: {source_path}")
    started = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with closing(sqlite3.connect(source_path)) as source:
        source.execute("PRAGMA foreign_keys=ON")
        source_integrity = source.execute("PRAGMA integrity_check").fetchone()[0]
        source_inventory = inventory(source)
        with tempfile.TemporaryDirectory(prefix="wardos-restore-drill-") as tempdir:
            temp = Path(tempdir)
            backup = temp / "verified-backup.sqlite3"
            candidate = temp / "simulated-active.sqlite3"
            restored = temp / "restored.sqlite3"
            with closing(sqlite3.connect(backup)) as destination:
                source.backup(destination)
            backup_digest = digest(backup)
            with closing(sqlite3.connect(backup)) as checked:
                backup_integrity = checked.execute("PRAGMA integrity_check").fetchone()[0]
                backup_inventory = inventory(checked)
            shutil.copy2(backup, candidate)
            with candidate.open("r+b") as stream:
                stream.seek(0)
                stream.write(b"WARDOS-CORRUPTION-DRILL")
                stream.flush()
            corruption_detected = False
            corruption_error = None
            try:
                with closing(sqlite3.connect(candidate)) as damaged:
                    result = damaged.execute("PRAGMA integrity_check").fetchone()[0]
                    corruption_detected = result != "ok"
                    corruption_error = result
            except sqlite3.DatabaseError as error:
                corruption_detected = True
                corruption_error = str(error)
            shutil.copy2(backup, restored)
            with closing(sqlite3.connect(restored)) as checked:
                restored_integrity = checked.execute("PRAGMA integrity_check").fetchone()[0]
                restored_inventory = inventory(checked)
            restored_digest = digest(restored)
            # La copia se conserva solo si se pide un destino: el ensayo por sí solo
            # comprueba que restaurar funciona, y luego borra todo. Un respaldo que no
            # existe en otro disco no es un respaldo.
            kept = None
            if args.out is not None:
                destination = args.out
                if destination.is_dir() or not destination.suffix:
                    destination.mkdir(parents=True, exist_ok=True)
                    marca = datetime.now().strftime("%Y%m%d-%H%M")
                    destination = destination / f"ronda-{marca}.sqlite3"
                else:
                    destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(backup, destination)
                if digest(destination) != backup_digest:
                    raise SystemExit(f"La copia llegó dañada a {destination}")
                kept = str(destination.resolve())
    result = {
        "startedAt": started,
        "completedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": str(source_path),
        "sourceIntegrity": source_integrity,
        "backupIntegrity": backup_integrity,
        "corruptionDetected": corruption_detected,
        "corruptionEvidence": corruption_error,
        "restoredIntegrity": restored_integrity,
        "inventoriesEqual": source_inventory == backup_inventory == restored_inventory,
        "backupAndRestoredSha256Equal": backup_digest == restored_digest,
        "tableCounts": restored_inventory,
        "copyKeptAt": kept,
        "activeDatabaseModified": False,
        "result": "PASS" if all((source_integrity == "ok", backup_integrity == "ok", corruption_detected, restored_integrity == "ok", source_inventory == restored_inventory, backup_digest == restored_digest)) else "FAIL",
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if result["result"] != "PASS":
        raise SystemExit("El ensayo de restauración no superó todas las comprobaciones")


if __name__ == "__main__":
    main()
