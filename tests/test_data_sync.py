import subprocess
import sys
from pathlib import Path

from agentic_governance import data as D

ROOT = Path(__file__).resolve().parents[1]


def test_json_matches_tsx():
    r = subprocess.run([sys.executable, str(ROOT / "scripts" / "sync_from_tsx.py"), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


def test_counts():
    assert len(D.failure_categories()) == 18
    assert len(D.cf_families()) == 14
    assert len(D.families()) == 10
    assert len(D.use_cases()) == 10
    assert len(D.tiers()) == 4
    assert len(D.trustable()) == 9
    assert all(3 <= len(f["controls"]) <= 5 for f in D.families())


def test_references_resolve():
    srcs = D.sources()
    cf = {c["code"] for c in D.cf_families()}
    ids = {c["id"] for c in D.controls()}
    for c in D.controls():
        assert all(r in srcs for r in c["refs"]), c["id"]
        assert set(c["cfLinks"]) <= cf, c["id"]
        assert all(1 <= n <= 18 for n in c["riskRefs"]), c["id"]
    for u in D.use_cases():
        assert all(s["gc"] in ids for s in u["steps"]), u["id"]
        assert set(u["cf"]) <= cf
