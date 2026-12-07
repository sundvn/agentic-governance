"""Phase 1 regressions on the six end-to-end cases (Appendix B of the hybrid brief) and the guides.

Tiers are deliberately NOT asserted here: the 7-factor tiers stay until the D1-D10 rescoring (phase 2)."""
import json
from pathlib import Path

import pytest

from agentic_governance import assess, to_markdown
from agentic_governance import data as D
from agentic_governance import context as C
from agentic_governance import rules as R
from agentic_governance.intake import Intake
from agentic_governance.llm import draft_intake, heuristic_intake
from agentic_governance.llm import extract as X
from agentic_governance.llm.providers import Provider, ProviderConfig
from agentic_governance.report import to_html, to_json

CASES = Path(__file__).resolve().parent / "fixtures" / "cases"
NAMES = ["case1_credit_underwriting", "case2_hr_screening", "case3_sre_remediation", "case4_citizen_dpi",
         "case5_coding_agent", "case6_openclaw_executive"]


def intake(name, **kw) -> Intake:
    return Intake.from_dict({**json.loads((CASES / f"{name}.intake.json").read_text(encoding="utf-8")), **kw})


def ids(a):
    return {s["id"] for s in a.steps} | {x["id"] for x in a.also_applies}


# ------------------------------------------------------------ closest guide (F-5)

@pytest.mark.parametrize("name,guide", [
    ("case1_credit_underwriting", "credit-lending"), ("case2_hr_screening", "hr-screening"),
    ("case3_sre_remediation", "it-ops-sre"), ("case4_citizen_dpi", "citizen-dpi"), ("case5_coding_agent", "coding-agent")])
def test_closest_guide_for_cases(name, guide):
    g = assess(intake(name)).closest_guide
    assert g["id"] == guide and g["close"] and g["similarity"] >= R.GUIDE_MIN


@pytest.mark.parametrize("agent_type", ["coding", "engineered", "platform"])
@pytest.mark.parametrize("users", ["internal_small", "external_large"])
def test_sre_case_never_matches_coding_guide(agent_type, users):
    # generic read_only / write_internal (added by LLM drafts) must not pull it towards coding-agent
    assert R.closest_guide(intake("case3_sre_remediation", agent_type=agent_type, users_affected=users))["id"] == "it-ops-sre"


def test_openclaw_case_has_no_close_guide():
    a = assess(intake("case6_openclaw_executive"))
    assert a.closest_guide["close"] is False and a.closest_guide["similarity"] < R.GUIDE_MIN
    md = to_markdown(a)
    assert "No close reference guide" in md and "Procurement" not in md.split("## How this is scored")[0].split("Stop condition")[-1]


def test_every_guide_is_its_own_closest_guide():
    for u in D.use_cases():
        g = R.closest_guide(Intake.from_dict(u["intake"]))
        assert g["id"] == u["id"] and g["close"], u["id"]


# ------------------------------------------------------------ people-facing controls (F-4)

def test_coding_case_has_no_people_facing_controls():
    a = assess(intake("case5_coding_agent"))
    assert not {"GC-9.1", "GC-9.2", "GC-9.3", "GC-9.4"} & ids(a)
    tp = [t for t in a.trustable if t["id"] == "Tp"]
    assert all("Tell people they are dealing with an agent" not in t["line"] for t in tp)
    assert not any(set(o["gc"]) <= {"GC-9.1", "GC-9.2"} for o in a.role_obligations)


def test_internal_sre_case_has_no_redress_controls():
    assert not {"GC-9.2", "GC-9.3", "GC-9.4"} & ids(assess(intake("case3_sre_remediation")))


@pytest.mark.parametrize("name", ["case1_credit_underwriting", "case2_hr_screening", "case4_citizen_dpi"])
def test_people_facing_cases_keep_redress(name):
    assert {"GC-9.1", "GC-9.2"} <= ids(assess(intake(name)))


def test_deployer_role_no_longer_pins_redress():
    assert "GC-9.2" not in C.ROLE_GC["deployer"] and "GC-9.2" not in C.ROLE_GC["both"]


def test_provider_keeps_disclosure_even_for_internal_agents():
    assert "GC-9.1" in ids(assess(intake("case5_coding_agent", role="provider")))


# ------------------------------------------------------------ caps and CF marking (F-4)

@pytest.mark.parametrize("name", NAMES)
def test_also_applies_capped_and_ranked(name):
    a = assess(intake(name))
    assert len(a.also_applies_shown) <= R.ALSO_CAP
    assert {x["id"] for x in a.also_applies_shown} <= {x["id"] for x in a.also_applies}
    md = to_markdown(a)
    line = next(l for l in md.splitlines() if l.startswith("Also applies"))
    assert line.count("GC-") == len(a.also_applies_shown)
    exp = json.loads(to_json(a))["assessment"]
    assert len(exp["also_applies"]) == len(a.also_applies)   # full list in the JSON export


@pytest.mark.parametrize("name", NAMES)
def test_cf_elevated_first_and_discriminating(name):
    a = assess(intake(name))
    flags = [c["elevated"] for c in a.cf]
    assert flags == sorted(flags, reverse=True)          # elevated first
    assert 0 < sum(flags) < len(flags)                     # not everything is elevated
    assert all(c["why"] for c in a.cf)


def test_cf_elevation_follows_the_use_case():
    code = {c["code"] for c in assess(intake("case5_coding_agent")).cf if c["elevated"]}
    assert {"CF-4", "CF-5", "CF-7"} <= code and "CF-12" not in code


# ------------------------------------------------------------ EU Annex III and sector hooks (F-6)

def _glob(a):
    return " ".join(h["text"] for h in a.hooks_global)


def test_hr_case_with_eu_is_definitively_high_risk():
    a = assess(intake("case2_hr_screening"))
    assert [x["point"] for x in a.annex_iii] == ["4(a)"]
    g = _glob(a)
    assert "Annex III point 4(a)" in g and "this use is high-risk" in g
    assert "Art. 26 deployer duties apply" in g and "if high-risk" not in g
    assert a.hooks_global[0]["src"] == "EUANNEX3" and a.hooks_global[0]["url"].endswith("/annex/3/")


@pytest.mark.parametrize("name,point", [("case1_credit_underwriting", "5(b)"), ("case4_citizen_dpi", "5(a)")])
def test_credit_and_benefits_with_eu(name, point):
    a = assess(intake(name, jurisdictions=["IN", "EU"]))
    assert f"Annex III point {point}" in _glob(a) and "if high-risk" not in _glob(a)
    assert "Art. 27: carry out a fundamental-rights impact assessment" in _glob(a)


def test_no_annex_iii_without_eu():
    a = assess(intake("case2_hr_screening", jurisdictions=["IN"]))
    assert a.annex_iii == [] and "Annex III" not in _glob(a)


def test_insurance_annex_iii_is_conditional():
    u = D.use_case("insurance-claims")
    a = assess({**u["intake"], "jurisdictions": ["IN", "EU"]})
    assert "life and health insurance; confirm" in _glob(a) and "this use is high-risk" not in _glob(a)


@pytest.mark.parametrize("sector,needle", [("bfsi", "RBI FREE-AI"), ("bfsi", "SEBI"), ("insurance", "IRDAI"),
                                           ("health", "ICMR"), ("critical_infrastructure", "NCIIPC")])
def test_india_sector_hooks_follow_sector(sector, needle):
    base = json.loads((CASES / "case5_coding_agent.intake.json").read_text(encoding="utf-8"))
    a = assess({**base, "sector": sector})
    assert any(needle in h["text"] for h in a.hooks_india)
    other = assess({**base, "sector": "technology"})
    assert not any(needle in h["text"] for h in other.hooks_india)


# ------------------------------------------------------------ description integrity (F-7)

class Fake(Provider):
    def __init__(self, reply):
        super().__init__(ProviderConfig(name="ollama", base_url="http://localhost:11434"))
        self.reply, self.system = reply, None

    def _chat(self, system, user):
        self.system = system
        return self.reply


def test_extract_prompt_is_evidence_based():
    assert "more cautious value" not in X.SYSTEM
    assert "assumptions" in X.SYSTEM and "read_only or write_internal" in X.SYSTEM


def test_llm_draft_keeps_source_text_and_assumptions():
    text = (CASES / "case4_citizen_dpi.txt").read_text(encoding="utf-8")
    reply = json.dumps({"name": "Citizen assistant", "description": "WhatsApp assistant for welfare schemes.",
                        "agent_type": "platform", "autonomy": "act_within_limits", "actions": ["public_service_delivery"],
                        "sector": "public_sector", "users_affected": "citizens_at_scale", "external_connections": ["dpi"],
                        "assumptions": ["Citizens are told the result before the weekly officer review."],
                        "source_text": "the LLM must not overwrite this"})
    p = Fake(reply)
    i, info = draft_intake(text, p)
    assert info["method"] == "llm:ollama" and i.source_text == text
    assert i.assumptions == ["Citizens are told the result before the weekly officer review."]
    a = assess(i)
    md, ht = to_markdown(a), to_html(a, print_button=False)
    assert "Assumptions to confirm" in md and "Assumptions to confirm" in ht
    assert "before the weekly officer review" in md
    assert "Expected to serve millions of citizens in multiple languages" not in md + ht   # verbatim text: JSON only
    assert json.loads(to_json(a))["assessment"]["intake"]["source_text"] == text


def test_offline_heuristic_keeps_source_text_but_adds_no_assumptions():
    text = (CASES / "case5_coding_agent.txt").read_text(encoding="utf-8")
    i = heuristic_intake(text)
    assert i.source_text == text and i.assumptions == []


# ------------------------------------------------------------ offline end-to-end on the free text

@pytest.mark.parametrize("name", NAMES)
def test_offline_free_text_cases_render_two_page_pdfs(name):
    a = assess(heuristic_intake((CASES / f"{name}.txt").read_text(encoding="utf-8")))
    assert to_markdown(a) and to_html(a)
    pytest.importorskip("fpdf")
    from agentic_governance.pdf import BOTTOM, _fit
    for i in (a, assess(intake(name, assumptions=["An assumption to confirm that is long enough to wrap onto a second line "
                                                 "of the header on page one of the PDF report."] * 3))):
        pdf, y1, y2 = _fit(i, None)[:3]
        assert pdf.pages_count == 2 and y1 <= BOTTOM and y2 <= 281.5, (name, y1, y2)
