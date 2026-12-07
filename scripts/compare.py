"""Rebuild the round-2 comparison table (type, tier, score, binding rule, guide and similarity, ellipsis count,
truncated assumptions) and the acceptance checks from report JSON exports.

    python scripts/compare.py --fixtures [--md]          # the 13 v2 fixtures, offline
    python scripts/compare.py --dir out/json [--md]      # report JSON files named <CASE>_*.json (agentic-gov --format json)
Exit code 1 if any acceptance item fails.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agentic_governance import compare as CMP  # noqa: E402


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument("--fixtures", action="store_true", help="assess tests/fixtures/usecases_v2 offline")
    src.add_argument("--dir", help="directory of report JSON exports")
    ap.add_argument("--md", action="store_true", help="print Markdown tables (default: JSON)")
    ap.add_argument("--no-contextual", action="store_true", help="with --fixtures: skip the synthetic contextual text")
    a = ap.parse_args(argv)
    if a.fixtures:
        rows, mds = CMP.from_fixtures(contextual=not a.no_contextual)
    else:
        rows, mds = CMP.from_dir(a.dir), {}
    acc = CMP.acceptance(rows, mds)
    if a.md:
        print(CMP.table_md(rows))
        print()
        print(CMP.acceptance_md(acc))
    else:
        print(json.dumps({"rows": rows, "acceptance": acc}, ensure_ascii=False, indent=1))
    return 0 if all(x["ok"] for x in acc) else 1


if __name__ == "__main__":
    sys.exit(main())
