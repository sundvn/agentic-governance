"""Phase 2: D1-D10 scoring, calibration, levers, granular CF, contextual text + validator, rendering, audit, cache, eval."""
import json
import subprocess
import sys
from pathlib import Path

import pytest

from agentic_governance import data as D
from agentic_governance import dimensions as DM
from agentic_governance.evaluation import (CASES_DIR, LLM_DIR, assess_fixture, contextual_share, fixtures)
from agentic_governance.intake import Intake, IntakeError
from agentic_governance.llm.contextualise import (BUDGET, LABEL, VARIES, apply, contextualise, mandatory_ids, truncate,
                                                  validate_contextual)
from agentic_governance.llm.extract import enforce_evidence
from agentic_governance.llm.fixture_provider import FixtureProvider
from agentic_governance.report import to_html, to_json, to_markdown
from agentic_governance.rules import assess

ROOT = Path(__file__).resolve().parents[1]
FIX = fixtures()
GOLDEN = json.loads((LLM_DIR / "golden.json").read_text(encoding="utf-8"))


def fp():
    return FixtureProvider(LLM_DIR, CASES_DIR)


def case(n):
    f = next(x for x in FIX if x["slug"].startswith(f"case{n}_"))
    return Intake.from_dict(f["intake"])


# ------------------------------------------------------------------ data

def test_dimension_data_from_site():
    dims = D.dimensions()
    assert [d["code"] for d in dims] == [f"D{n}" for n in range(1, 11)]
    assert {d["code"] for d in dims if d["override"]} == {"D2", "D3", "D5", "D6", "D7", "D9", "D10"}
    for d in dims:
        src = {a["score"]: a["source"] for a in d["anchors"]}
        assert src[0] == "site" and src[3] == "site"
        assert src[1] == src[2] == "interpolated (owner to confirm)"


def test_both_control_sets_in_data():
    assert len(D.controls()) == 40
    assert len(D.cf_controls()) == 66
    assert {c["family"] for c in D.cf_controls()} == {c["code"] for c in D.cf_families()}
    assert len(D.incidents()) == 78
    assert all(1 <= n <= 18 for x in D.incidents() for n in x["failures"])


def test_site_routes_cover_badges():
    r = D.site_routes()
    for kind, route in r["badges"].items():
        assert route in r["routes"], kind
    assert D.badge_link("GC-2.1").endswith("#/governance-controls-visual")      # 8.3: visual-framework routes
    assert D.badge_link("CF-9.2").endswith("#/control-families-visual")
    assert D.badge_link("S4").endswith("#/scales-pillars")
    assert D.badge_link("Tp").endswith("#/wheel") and D.badge_link("x", kind="TRUSTABLE").endswith("#/wheel")
    assert D.site_link("agent-types").endswith("#/overview")
    assert D.badge_link("F13").endswith("#/taxonomy")
    assert D.badge_link("D3").endswith("#/dimensions")
    assert D.badge_link("IN") == ""


# ------------------------------------------------------------------ calibration

@pytest.mark.parametrize("f", FIX, ids=[f["slug"] for f in FIX])
def test_calibration_expected_tier(f):
    assert assess_fixture(f).tier == f["expected"]


def test_site_formula_thresholds():
    assert [DM.sum_tier(n) for n in (0, 7, 8, 15, 16, 23, 24, 30)] == [1, 1, 2, 2, 3, 3, 4, 4]


def test_override_only_at_three():
    base = {f"D{n}": 1 for n in range(1, 11)}
    assert DM.evaluate(base, [])[0] == 2
    assert DM.evaluate({**base, "D7": 2}, [])[0] == 2          # override dimension at 2: no override
    assert DM.evaluate({**base, "D7": 3}, [])[0] == 3          # at 3: at least Tier 3
    assert DM.evaluate({**base, "D4": 3}, [])[0] == 2          # D4 is not an override dimension
    triad = {**base, "D2": 3, "D3": 3, "D10": 3}
    assert DM.evaluate(triad, [])[0] == 4


def test_case2_binds_on_outcome_triad():
    a = assess(case(2))
    assert a.tier == 4 and a.score == 22
    assert a.binding[0]["dimension"] == "D2+D3+D10"
    assert "Tier 4 because" in a.tier_line


def test_explicit_dimensions_win_and_floors_stay():
    i = case(5)
    assert assess(i).tier == 2
    i.dimensions = {"D6": 3}
    a = assess(i)
    assert a.tier == 3 and next(d for d in a.dimensions if d["code"] == "D6")["source"] == "intake"
    j = case(3)                       # floors are not lowered by explicit scores
    j.dimensions = {"D7": 0}
    assert assess(j).tier >= 2


def test_intake_validates_dimensions():
    with pytest.raises(IntakeError):
        Intake(dimensions={"D11": 2}).validate()
    with pytest.raises(IntakeError):
        Intake(dimensions={"D1": 5}).validate()
    i = Intake.from_dict({"dimensions": {"D1": "2", "D3": 9}, "interaction_setting": "agent_to_agent"}, strict=False)
    assert i.dimensions == {"D1": 2} and i.interaction_setting == ["agent_to_agent"]


def test_levers_are_deterministic_and_move_the_tier():
    a = assess(case(3))
    down = [l for l in a.levers if l["direction"] == "down"]
    assert down and down[0]["dimension"] == "D7" and down[0]["new_tier"] == 2
    assert all(l["new_tier"] != a.tier for l in a.levers)
    assert assess(case(3)).levers == a.levers
    b = assess(case(6))   # R2-3: the open-agent floor here rests on moving money, not on autonomy, so lowering D1
    assert not any(l["dimension"] == "D1" and l["direction"] == "down" for l in b.levers)   # does not lift it
    c = assess({**case(6).to_dict(), "actions": ["read_only", "write_internal", "external_messages"],
                "autonomy": "fully_autonomous", "money_limits": {}})
    assert any(l["dimension"] == "D1" and l["new_tier"] == 3 for l in c.levers)   # discretion-only floor rests on D1


def test_interaction_setting_derivation_and_scene():
    assert DM.interaction(case(2)) == ["agent_to_consumer"]
    assert DM.interaction(case(5)) == ["agent_to_business"]
    i = Intake(external_connections=["external_agents"], users_affected="external_small")
    assert DM.interaction(i) == ["agent_to_agent", "agent_to_business"]
    a = assess(case(1))
    assert a.interaction and a.interaction[0]["risk"] and a.interaction[0]["safeguards"]


def test_per_capability_flag(monkeypatch):
    i = case(5)
    i.capabilities = [{"name": "read code", "actions": ["read_only"]},
                      {"name": "deploy", "actions": ["production_change"], "autonomy": "act_within_limits"}]
    assert assess(i).capability_tiers == []                     # off by default
    a = assess(i, per_capability=True)
    assert [c["tier"] for c in a.capability_tiers] == [1, 3] and a.tier == 3
    monkeypatch.setenv("AG_PER_CAPABILITY", "1")
    assert assess(i).tier == 3


# ------------------------------------------------------------------ both control sets on every report

@pytest.mark.parametrize("f", FIX, ids=[f["slug"] for f in FIX])
def test_gc_and_granular_cf_both_selected(f):
    a = assess_fixture(f)
    assert a.steps and a.cf
    g = [x for c in a.cf for x in c.get("controls", [])]
    assert g, "granular CF controls must be selected alongside the GC controls"
    t = a.intake["agent_type"]
    for x in g:
        c = D.cf_control(x["id"])
        assert t in c["agentTypes"] and (c["everyAgentMinimum"] or c["minTier"] <= a.tier)
    md, html = to_markdown(a), to_html(a)
    assert g[0]["id"] in md and g[0]["id"] in html and a.steps[0]["id"] in html


def test_every_top_risk_has_an_incident_with_grade():
    a = assess(case(1))
    for c in a.categories:
        assert c["incident"] and c["incident"]["grade"] in D.GRADE_ORDER and c["id"] in next(
            x for x in D.incidents() if x["id"] == c["incident"]["id"])["failures"]


def test_raci_excerpt_actors_for_type():
    a = assess(case(5))   # coding, internal
    assert "Affected Person" not in a.raci["actors"] and "Tool / Skill Publisher" in a.raci["actors"]
    b = assess(case(2))
    assert "Affected Person" in b.raci["actors"] and "Regulator" in b.raci["actors"]
    assert all(len(r["cells"]) == len(b.raci["actors"]) for r in b.raci["rows"])


# ------------------------------------------------------------------ validator

def base():
    return assess(case(1))


def test_validator_drops_unknown_and_unselected():
    a = base()
    other = next(c["id"] for c in D.controls() if c["id"] not in {s["id"] for s in a.steps} | {x["id"] for x in a.also_applies})
    clean, acts = validate_contextual({"controls": [
        {"id": "GC-99.9", "contextual_text": "x" * 50},
        {"id": other, "contextual_text": "Specific text about the underwriting assistant and its credit files here."},
        {"id": a.steps[0]["id"], "contextual_text": "The underwriting assistant drafts credit notes; owners check each one."}]}, a)
    assert list(clean["controls"]) == [a.steps[0]["id"]]
    assert any("GC-99.9: not in the catalog" in x for x in acts) and any(f"{other}: not selected" in x for x in acts)


def test_validator_adds_go_to_suggested_never_must_haves():
    a = base()
    spare = next(c["id"] for c in D.controls() if c["id"] not in {s["id"] for s in a.steps} | {x["id"] for x in a.also_applies})
    steps_before = [s["id"] for s in a.steps]
    clean, acts = validate_contextual({"proposals": {"add": [{"id": spare, "reason": "relevant"}, {"id": "GC-0.0"}]}}, a)
    apply(a, clean)
    assert [x["id"] for x in a.suggested] == [spare]
    assert [s["id"] for s in a.steps] == steps_before
    assert "Suggested by analysis" in to_markdown(a)


def test_validator_refuses_mandatory_drop_and_flags_others():
    a = base()
    assert {"GC-2.1", "GC-2.3", "GC-5.2", "CF-1", "CF-10"} <= mandatory_ids(a)
    other = next(s["id"] for s in a.steps if s["id"] not in mandatory_ids(a))
    clean, acts = validate_contextual({"proposals": {"drop": [{"id": "GC-2.1", "reason": "no"}, {"id": other, "reason": "dup"}]}}, a)
    assert any("GC-2.1: refused" in x for x in acts)
    assert clean["flagged"] == [{"id": other, "reason": "dup"}]
    apply(a, clean)
    assert other in [s["id"] for s in a.steps]          # stays listed
    assert "Flagged for reviewer" in to_markdown(a)


def test_mandatory_includes_gc63_at_tier4():
    assert "GC-6.3" in mandatory_ids(assess(case(2)))
    assert "GC-6.3" not in mandatory_ids(assess(case(5)))


def test_validator_budgets_and_sentence_truncation():
    a = base()
    sid = a.steps[0]["id"]
    long = "The assistant drafts every credit note for the officer. " * 8
    clean, acts = validate_contextual({"controls": [{"id": sid, "contextual_text": long, "why_here": "Because " * 40}],
                                       "kpis": [f"KPI {n} for approvals" for n in range(7)],
                                       "red_flags": [f"flag {n} observed" for n in range(9)]}, a)
    c = clean["controls"][sid]
    assert len(c["contextual_text"]) <= BUDGET["contextual_text"] and c["contextual_text"].endswith(".")
    assert len(c["why_here"]) <= BUDGET["why_here"]
    assert len(clean["kpis"]) == 4 and len(clean["red_flags"]) == 5
    assert any("shortened at a sentence boundary" in x for x in acts)
    t = truncate("One two three four five six", 12)
    assert "…" not in t and t.endswith(".") and "One two three four five six".startswith(t[:-1])   # R2-5


def test_validator_guard_removes_wrong_tier_and_unselected_ids():
    a = base()
    sid = a.steps[0]["id"]
    clean, acts = validate_contextual({"controls": [{"id": sid, "contextual_text": "This is really Tier 1. Officers review each credit note before it is sent."}],
                                       "summary": "It is Tier 2. It also needs GC-10.9 everywhere. Owners approve each note.",
                                       "owner_role": "Head of Credit"}, a)
    assert clean["controls"][sid]["contextual_text"] == "Officers review each credit note before it is sent."
    assert clean["summary"] == "Owners approve each note."
    assert any("sentence(s)" in x for x in acts)


def test_validator_falls_back_to_canonical():
    a = base()
    clean, acts = validate_contextual("not json at all", a)
    assert clean["controls"] == {} and "unparseable" in acts[0]
    st = (D.control(a.steps[0]["id"]) or {})["statement"]
    clean, acts = validate_contextual({"controls": [{"id": a.steps[0]["id"], "contextual_text": st[:200]}]}, a)
    assert a.steps[0]["id"] not in clean["controls"]
    apply(a, clean)
    assert a.steps[0].get("contextual") is None and a.steps[0]["step"] in to_markdown(a)


def test_extract_requires_quotes_for_scores_of_2_or_3():
    d = Intake.from_dict({"dimensions": {"D3": 3, "D7": 2, "D1": 1},
                          "dimension_evidence": {"D3": "transfers cannot be reversed", "D7": "invented quote"}}, strict=False)
    dropped = enforce_evidence(d, "Wire transfers cannot be reversed once sent.")
    assert dropped == ["D7"] and d.dimensions == {"D3": 3, "D1": 1} and "D7" in d.assumptions[-1]


# ------------------------------------------------------------------ golden (FixtureProvider)

@pytest.mark.parametrize("f", FIX, ids=[f["slug"] for f in FIX])
def test_fixture_golden(f):
    from tests.fixtures.llm.make_fixtures import golden_entry
    a = contextualise(assess_fixture(f), fp())
    assert golden_entry(a) == GOLDEN[f["slug"]]
    assert contextual_share(a) >= 0.8
    assert a.tier == f["expected"]


def test_contextual_rendering_and_labels():
    a = contextualise(assess_fixture(FIX[10]), fp())
    html, md, js = to_html(a), to_markdown(a), json.loads(to_json(a))
    assert LABEL in html and VARIES in html
    assert "<details class='cs'><summary>Canonical statement</summary>" in html
    assert "Appendix: canonical control statements" in md
    s0 = a.steps[0]
    assert s0["contextual"] in md and s0["title"] in md
    rec = js["audit_record"]
    for k in ("provider", "model", "prompt_version", "data_sha256", "validated", "validator_actions", "timestamp"):
        assert k in rec
    assert rec["provider"] == "fixture" and rec["prompt_version"] == "contextualise-2" and "reprompt" in rec
    assert js["assessment"]["steps"][0]["statement"]


def test_offline_has_no_llm_content():
    a = assess(case(1))
    html, md, js = to_html(a), to_markdown(a), json.loads(to_json(a))
    assert LABEL not in html and "Appendix: canonical" not in md and js["audit_record"] is None


def test_cache_opt_in(tmp_path, monkeypatch):
    monkeypatch.delenv("AG_LLM_CACHE", raising=False)
    p = fp()
    a = contextualise(assess(case(1)), p)
    assert a.llm_audit["cache"] == "off" and a.llm_audit["note"] == VARIES
    a1 = contextualise(assess(case(1)), p, cache=str(tmp_path))
    n = len(p.calls)
    a2 = contextualise(assess(case(1)), p, cache=str(tmp_path))
    assert a1.llm_audit["cache"] == "miss" and a2.llm_audit["cache"] == "hit" and len(p.calls) == n
    assert a1.llm_audit["cache_key"] == a2.llm_audit["cache_key"] and len(list(tmp_path.iterdir())) == 1
    assert VARIES not in to_html(a2)
    p2 = FixtureProvider(LLM_DIR, CASES_DIR, model="other")
    a3 = contextualise(assess(case(1)), p2, cache=str(tmp_path))
    assert a3.llm_audit["cache"] == "miss"


def test_deep_links_html_and_pdf():
    pytest.importorskip("fpdf")
    from agentic_governance.pdf import to_pdf
    a = assess(case(1))
    html = to_html(a)
    for route in ("governance-controls-visual", "control-families-visual", "taxonomy", "wheel"):
        assert f"https://governing-agentic-ai.ai.studio/#/{route}" in html
    pdf = to_pdf(a)
    assert b"governing-agentic-ai.ai.studio/#/control-families-visual" in pdf and b"/URI" in pdf


def _max_length_assessment():
    i = Intake(name="M" * 20 + " " + "Maximum-length use case name for the layout test " * 2, description=("Long description of the use case. " * 9)[:300],
               agent_type="open", role="both", autonomy="fully_autonomous",
               actions=["payments", "decisions_about_people", "public_service_delivery", "production_change", "code_execution",
                        "external_messages", "write_internal"], data_sensitivity="sensitive_personal", sector="public_sector",
               users_affected="citizens_at_scale", external_connections=["internet", "third_party_apis", "external_agents", "dpi"],
               reversibility="irreversible", jurisdictions=["IN", "EU", "SG", "UK", "US", "HK"],
               assumptions=[("Assumption text that is long enough to wrap across the line. " * 5)[:240] for _ in range(8)])
    a = assess(i)
    s220 = ("Contextual text at the full budget for this control and use case. " * 5)[:219].rsplit(" ", 1)[0] + "."
    raw = {"controls": [{"id": s["id"], "contextual_text": s220, "why_here": ("Why here, at the full budget. " * 6)[:119]} for s in a.steps]
           + [{"id": c["code"], "contextual_text": s220} for c in a.cf],
           "proposals": {"add": [{"id": c["id"], "reason": ("Reason at the full budget. " * 8)[:139]}
                                 for c in D.cf_controls() if c["id"] not in {g["id"] for f in a.cf for g in f.get("controls", [])}][:3]},
           "owner_role": ("Owner role " * 10)[:89], "kpis": [("KPI at the budget " * 6)[:89]] * 4,
           "red_flags": [("Red flag at budget " * 5)[:79]] * 5, "assumptions": [("LLM assumption " * 12)[:159]] * 5,
           "summary": ("Summary sentence for the committee. " * 30)[:899]}
    clean, _ = validate_contextual(raw, a)
    return apply(a, clean)


def test_two_pages_with_max_length_text():
    pytest.importorskip("fpdf")
    from agentic_governance.pdf import fit_report
    a = _max_length_assessment()
    assert a.tier == 4 and len(a.suggested) == 3
    r = fit_report(a)
    assert r["pages"] == 2 and r["fits"], r


def test_eval_script_with_fixtures(tmp_path):
    r = subprocess.run([sys.executable, str(ROOT / "scripts" / "eval_cases.py"), "--fixtures", "--no-pages", "--guides",
                        "--judge", "--out", str(tmp_path)], capture_output=True, text=True, cwd=ROOT)
    assert r.returncode == 0, r.stdout + r.stderr
    sc = json.loads((tmp_path / "scorecard.json").read_text())
    assert sc["summary"]["tier_matches"] == 16 and sc["summary"]["contextual_pct_min"] >= 80
    assert "not live LLM output" in sc["label"]
