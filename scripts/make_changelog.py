"""Write CHANGELOG.md from versions.json (the one list of versions). --check fails if it is out of date."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def render():
    data = json.loads((ROOT / "versions.json").read_text(encoding="utf-8"))
    lines = ["# Changelog", "", "Generated from versions.json by scripts/make_changelog.py. Do not edit by hand.", ""]
    for r in data["releases"]:
        lines.append(f"## {r['version']} ({r['date']}): {r['title']}")
        lines.append("")
        lines.extend(f"- {c}" for c in r.get("changes", []))
        lines.append("")
    return "\n".join(lines)


if __name__ == "__main__":
    text = render()
    path = ROOT / "CHANGELOG.md"
    if "--check" in sys.argv:
        ok = path.exists() and path.read_text(encoding="utf-8") == text
        print("CHANGELOG.md is up to date" if ok else "CHANGELOG.md is out of date: run python scripts/make_changelog.py")
        sys.exit(0 if ok else 1)
    path.write_text(text, encoding="utf-8")
    print("wrote", path)
