from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re


VERSION = re.compile(r"\*\*Versión:\*\*\s*([0-9]+(?:\.[0-9]+)*)", re.IGNORECASE)
REVISION = re.compile(
    r"\*\*(?:Revisión de evidencia|Última revisión(?: de evidencia)?|Fecha de revisión):\*\*\s*"
    r"(\d{2}-\d{2}-\d{4}|\d{4}-\d{2}-\d{2})",
    re.IGNORECASE,
)
STATE = re.compile(r"\*\*Estado:\*\*\s*([^\n·]+)", re.IGNORECASE)
TITLE = re.compile(r"^#\s+(.+)$", re.MULTILINE)


def iso_date(value: str | None) -> str | None:
    if not value:
        return None
    for pattern in ("%d-%m-%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(value, pattern).date().isoformat()
        except ValueError:
            continue
    return None


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Cataloga fichas de la bóveda sin activarlas ni interpretar su contenido clínico."
    )
    parser.add_argument("vault", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    vault = args.vault.resolve()
    if not vault.is_dir():
        raise SystemExit(f"Bóveda no encontrada: {vault}")

    items = []
    for path in sorted(vault.rglob("*Ficha clínica*.md.md"), key=lambda item: str(item).casefold()):
        raw = path.read_bytes()
        text = raw.decode("utf-8")
        version_match = VERSION.search(text)
        revision_match = REVISION.search(text)
        state_match = STATE.search(text)
        title_match = TITLE.search(text)
        relative = path.relative_to(vault).as_posix()
        version = version_match.group(1) if version_match else None
        revision_date = iso_date(revision_match.group(1) if revision_match else None)
        state = state_match.group(1).strip() if state_match else None
        is_index = bool(state and "índice" in state.casefold())
        eligible = bool(version and revision_date and state and not is_index)
        items.append(
            {
                "vaultReference": relative,
                "title": title_match.group(1).strip() if title_match else path.stem,
                "specialtyFolder": path.parent.name,
                "cardVersion": version,
                "cardRevisionDate": revision_date,
                "declaredState": state,
                "contentSha256": hashlib.sha256(raw).hexdigest(),
                "activationEligible": eligible,
                "ineligibilityReasons": [
                    reason
                    for condition, reason in (
                        (not version, "MISSING_VERSION"),
                        (not revision_date, "MISSING_REVISION_DATE"),
                        (not state, "MISSING_DECLARED_STATE"),
                        (is_index, "NAVIGATION_INDEX_NOT_CLINICAL_CARD"),
                    )
                    if condition
                ],
                "applicationEntryId": "lib_appendicitis_v03"
                if relative.endswith("Apendicitis aguda - Ficha clínica.md.md")
                else None,
            }
        )

    payload = {
        "schemaVersion": 1,
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "sourcePolicy": "Local Obsidian vault; inventory only; no card is activated by this file.",
        "cardCount": len(items),
        "activationEligibleCount": sum(item["activationEligible"] for item in items),
        "applicationEntryCount": sum(bool(item["applicationEntryId"]) for item in items),
        "cards": items,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Fichas: {payload['cardCount']} · elegibles por metadatos: "
        f"{payload['activationEligibleCount']} · activas en aplicación: {payload['applicationEntryCount']}"
    )


if __name__ == "__main__":
    main()
