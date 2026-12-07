"""Round 2: guides with a domain field, new sectors + critical-function flag, money bands, open-first agent type,
truncation without ellipses, incident tags, case-specific risks, jurisdiction-filtered hooks, badge links."""
import json
import subprocess
import sys
from pathlib import Path

import pytest

from agentic_governance import compare as CMP
from agentic_governance import data as D
from agentic_governance import dimensions as DM
from agentic_governance.evaluation import CASES_DIR, LLM_DIR, EXPECTED_V2, EXPECTED_V2_TYPE, assess_fixture, v2_fixtures
from agentic_governance.intake import Intake, fit_assumptions
from agentic_governance.llm.contextualise import reprompt_shorten
from agentic_governance.llm.extract import heuristic_intake
from agentic_governance.llm.fixture_provider import FixtureProvider
from agentic_governance.llm.guide_pick import validate_pick
from agentic_governance.report import to_markdown
from agentic_governance.rules import assess, filter_hooks, regulatory_hooks
from agentic_governance.text import fit_text, has_ellipsis

ROOT = Path(__file__).resolve().parents[1]
V2 = {f["code"]: f for f in v2_fixtures()}


def v2(code):
    return assess_fixture(V2[code])


@pytest.fixture(scope="module")
def compared():
    return CMP.from_fixtures(contextual=True)


# ------------------------------------------------------------------ acceptance (the brief's nine items)

def test_all_acceptance_items_pass(compared):
    rows, mds = compared
    items = CMP.acceptance(rows, mds)
    assert len(items) == 9
    assert [x["item"] for x in items if not x["ok"]] == []


@pytest.mark.parametrize("code", sorted(EXPECTED_V2))
def test_v2_tier_and_type(code):
    a = v2(code)
    assert a.tier == EXPECTED_V2[code]
    assert a.intake["agent_type"] == EXPECTED_V2_TYPE[code[0]]


def test_heuristic_types_open_first():
    for code, f in V2.items():
        assert heuristic_intake(f["text"]).agent_type == EXPECTED_V2_TYPE[code[0]], code


def test_heuristic_records_agent_type_reason():
    i = heuristic_intake(V2["A3"]["text"])
    assert i.agent_type == "open" and i.agent_type_reason


# ------------------------------------------------------------------ R2-2 sectors / critical function

def test_telecom_care_bot_not_critical_infra():
    i = heuristic_intake(V2["P1"]["text"])
    assert i.sector == "telecom" and i.operates_critical_function is False
    a = v2("P1")
    assert a.tier == 3 and any("D9" in b.get("dimension", "") or "D4" in b.get("dimension", "") for b in a.binding)


def test_energy_trading_always_on_is_open_and_t4():
    a = v2("A3")
    assert a.intake["agent_type"] == "open" and a.tier == 4
    rules = " ".join(b["rule"] for b in a.binding)
    assert "critical" in rules.lower()


def test_critical_flag_needs_acting_autonomy():
    base = dict(V2["A3"]["intake"])
    i = Intake.from_dict({**base, "autonomy": "suggest", "actions": ["read_only"], "money_limits": {}})
    assert not any("critical" in f.why.lower() for f in DM.floors(i))
    assert any("critical" in f.why.lower() for f in DM.floors(Intake.from_dict(base)))


def test_new_sector_weights():
    w = DM._SECTOR
    assert w["telecom"] == 3 and w["energy_utilities"] == 3 and w["pharma_life_sciences"] == 3
    assert w["manufacturing"] == 1 and w["retail"] == 1 and w["education"] == 2


# ------------------------------------------------------------------ R2-3 money

def test_po_25k_counts_as_commits_spend():
    a = v2("E2")
    assert "commits_spend" in a.intake["actions"]
    assert "commits spend up to USD 25k per PO" in to_markdown(a)
    assert a.tier == 3


def test_money_bands_and_env_override(monkeypatch):
    i = Intake.from_dict({"name": "x", "actions": ["moves_money"],
                          "money_limits": {"moves_money": {"limit": 500, "currency": "USD", "per": "payment"}}})
    assert DM.money_band(i) == 0
    i.money_limits["moves_money"]["limit"] = 5000
    assert DM.money_band(i) == 1
    i.money_limits["moves_money"]["limit"] = 25000
    assert DM.money_band(i) == 2
    i.money_limits = {}
    assert DM.money_band(i) == 1                                  # no limit stated -> middle band
    monkeypatch.setenv("AG_MONEY_BANDS", "10000,100000")
    i.money_limits = {"moves_money": {"limit": 5000, "currency": "USD", "per": "payment"}}
    assert DM.money_band(i) == 0
    assert DM.money_band(Intake.from_dict({"name": "y", "actions": ["read_only"]})) is None


def test_legacy_payments_alias():
    i = Intake.from_dict({"name": "x", "actions": ["read_only", "payments"]})
    assert "moves_money" in i.actions and "payments" not in i.actions
    Intake(name="y", actions=["payments"]).validate()


def test_negotiation_commits_spend_sets_d3():
    d = {x["code"]: x for x in v2("E2").dimensions}
    assert d["D3"]["score"] == 3


# ------------------------------------------------------------------ R2-5 truncation

def test_fit_text_never_ellipsis_or_mid_word():
    s = ("The agent drafts replies for customers. It never sends without review, and it logs every draft "
         "for the weekly audit by the operations lead.")
    for n in (20, 45, 60, 90, 130):
        t = fit_text(s, n)
        assert len(t) <= n and not has_ellipsis(t) and t.endswith(".")
        last = t.rstrip(".").split()[-1]
        assert last in s.replace(".", "").replace(",", "").split() or last.rstrip(",") in s


def test_assumptions_capped():
    xs = [f"field{n} = value: " + "reason " * 60 for n in range(9)]
    out = fit_assumptions(xs)
    assert len(out) <= 5 and all(len(x) <= 200 and not has_ellipsis(x) for x in out)


class _Short:
    def __init__(self, reply):
        self.reply = reply
        self.calls = 0

    def chat(self, system, user):
        self.calls += 1
        if isinstance(self.reply, Exception):
            raise self.reply
        return self.reply


def test_reprompt_success_and_fallback():
    long = "word " * 400
    raw = {"summary": long}
    p = _Short(json.dumps({"fields": {"summary": "Short summary."}}))
    e = reprompt_shorten(raw, p)
    assert p.calls == 1 and e["shortened"] == ["summary"] and raw["summary"] == "Short summary."
    raw = {"summary": long}
    e = reprompt_shorten(raw, _Short(RuntimeError("down")))
    assert e["still_over"] == ["summary"] and e["status"].startswith("failed")
    assert reprompt_shorten({"summary": "fine"}, _Short("{}"))["status"] == "not needed"


# ------------------------------------------------------------------ R2-1 guides

def test_guide_pick_validation():
    a = v2("E1")
    cands = [c["id"] for c in a.closest_guide["candidates"]]
    assert cands
    assert validate_pick(json.dumps({"choice": cands[0], "reason": "same function"}), a)[0]["choice"] == cands[0]
    assert validate_pick('{"choice": "none", "reason": "no match"}', a)[0] == {"choice": None, "reason": "no match."} \
        or validate_pick('{"choice": "none", "reason": "no match"}', a)[0]["choice"] is None
    assert validate_pick('{"choice": "not-a-guide"}', a)[0] == {}


def test_no_close_guide_links_agent_type_chapter():
    a = v2("A1")
    assert not a.closest_guide.get("close")
    md = to_markdown(a)
    assert "No close reference guide" in md and D.site_link("agent-types") in md


def test_no_cross_domain_guides():
    for code in V2:
        a = v2(code)
        g = a.closest_guide
        if g.get("close"):
            from agentic_governance.domains import guide_domain
            assert guide_domain(g["id"]) == g["domain"], code


# ------------------------------------------------------------------ R2-6 incidents

def test_incident_threshold_and_omission():
    assert D.INCIDENT_MIN == 0.5
    a = v2("C1")
    for c in a.categories:
        for x in c.get("incidents", []):
            assert x["match"] >= 0.5


def test_tag_incidents_check():
    r = subprocess.run([sys.executable, "scripts/tag_incidents.py", "--check"], cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


# ------------------------------------------------------------------ R2-7 risks

def test_coding_variants_have_distinct_top6():
    tops = [tuple(c["id"] if isinstance(c, dict) else c for c in v2(k).categories[:6]) for k in ("C1", "C2", "C3")]
    assert len(set(tops)) == 3


# ------------------------------------------------------------------ R2-8 boilerplate

def test_hook_jurisdiction_filter():
    a = v2("P4")
    i = Intake.from_dict({**a.intake, "jurisdictions": ["IN"], "sector": "bfsi"})
    assert "MAS" not in json.dumps(regulatory_hooks(i, 3))
    j = Intake.from_dict({**a.intake, "jurisdictions": ["SG"], "sector": "bfsi"})
    assert "MAS" in json.dumps(regulatory_hooks(j, 3))
    assert not any("MAS" in json.dumps(v2(c).hooks_global) for c in V2 if V2[c]["intake"].get("jurisdictions") == ["IN"])


def test_gc9_only_for_people_facing():
    for code in V2:
        a = v2(code)
        if not CMP._facing(Intake.from_dict(a.intake)):
            assert not any(str(s.get("id", "")).startswith("GC-9.") for s in a.steps), code


def test_annex_iii_ids():
    from agentic_governance.rules import annex_iii
    items = annex_iii(Intake.from_dict(V2["P4"]["intake"]))
    assert items and all(x.get("id", "").startswith("annex-iii-") for x in items)


def test_owner_to_confirm_once_in_meters():
    from agentic_governance.visual import meters_md
    m = meters_md(v2("E1"))
    assert ("\n".join(m) if isinstance(m, list) else m).lower().count("owner to confirm") <= 1


# ------------------------------------------------------------------ 8.3 badge links

def test_badge_links_in_markdown():
    md = to_markdown(v2("E2"))
    for route in ("#/taxonomy", "#/dimensions", "#/governance-controls-visual", "#/control-families-visual", "#/wheel"):
        assert route in md, route


# ------------------------------------------------------------------ golden v2 + script

def test_golden_v2_pinned():
    g = json.loads((LLM_DIR / "golden_v2.json").read_text(encoding="utf-8"))
    for code, f in V2.items():
        a = assess_fixture(f)
        key = next(k for k in g if k.startswith(code) or k == f["slug"] or k == a.intake["name"])
        assert g[key]["tier"] == a.tier, code


def test_compare_script_exits_zero():
    r = subprocess.run([sys.executable, "scripts/compare.py", "--fixtures", "--md"], cwd=ROOT, capture_output=True,
                       text=True)
    assert r.returncode == 0, r.stdout[-2000:] + r.stderr[-2000:]
    assert "| A1 |" in r.stdout or "A1" in r.stdout
