"""Build a Hugging Face Space folder (build/space) from this repo.

The GitHub README stays clean; the Space copy gets the YAML header Spaces needs (spaces/README.header.yml).
Usage:  python scripts/build_space.py [--out build/space]
"""
from __future__ import annotations

import argparse
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INCLUDE = ["agentic_governance", "playground", ".streamlit", "examples", "app.py", "Dockerfile", ".dockerignore",
           "requirements.txt", "pyproject.toml", "LICENSE", "POLICY_NOTICE.md", "PUBLISHING.md"]
IGNORE = shutil.ignore_patterns("__pycache__", "*.pyc", ".pytest_cache", "*.pdf", "*.png")  # Spaces reject plain-git binaries


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--out", default=str(ROOT / "build" / "space"))
    a = ap.parse_args(argv)
    out = Path(a.out)
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    for name in INCLUDE:
        src = ROOT / name
        if src.is_dir():
            shutil.copytree(src, out / name, ignore=IGNORE)
        elif src.exists():
            shutil.copy2(src, out / name)
    header = (ROOT / "spaces" / "README.header.yml").read_text(encoding="utf-8").strip()
    body = (ROOT / "README.md").read_text(encoding="utf-8")
    (out / "README.md").write_text(header + "\n\n" + body, encoding="utf-8")
    print(f"Space folder ready: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
