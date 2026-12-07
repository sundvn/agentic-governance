import pytest

from agentic_governance import Intake, IntakeError, assess
from agentic_governance import data as D


@pytest.mark.parametrize("uc", D.use_cases(), ids=lambda u: u["id"])
def test_engine_tier_matches_reference_guide(uc):
    a = assess(Intake.from_dict({**uc["intake"], "name": uc["name"]}))
    assert a.tier == uc["tier"]
    assert a.closest_guide["id"] == uc["id"]


def test_deterministic():
    i = Intake.from_dict(D.use_case("procurement-ap")["intake"])
    assert assess(i).to_dict() == assess(i).to_dict()


def test_floors():
    base = dict(agent_type="engineered", autonomy="suggest", actions=["read_only"], data_sensitivity="public",
                sector="general", users_affected="internal_small", external_connections=[], reversibility="reversible")
    assert assess(base).tier == 1
    assert assess({**base, "actions": ["decisions_about_people"]}).tier >= 3
    assert assess({**base, "external_connections": ["dpi"]}).tier >= 3
    assert assess({**base, "sector": "critical_infrastructure", "autonomy": "act_within_limits"}).tier == 4
    assert assess({**base, "actions": ["payments"], "autonomy": "fully_autonomous"}).tier == 4


def test_conditional_controls():
    a = assess(D.use_case("citizen-dpi")["intake"])
    ids = {s["id"] for s in a.steps} | {x["id"] for x in a.also_applies}
    assert {"GC-6.4", "GC-6.3", "GC-10.1", "GC-9.3"} <= ids
    r = assess(D.use_case("research-assistant")["intake"])
    rids = {s["id"] for s in r.steps} | {x["id"] for x in r.also_applies}
    assert "GC-6.4" not in rids and "GC-6.3" not in rids
    assert all(D.control(x)["minTier"] <= 1 or x in {"GC-3.1", "GC-3.2", "GC-5.3", "GC-9.2"} for x in rids)


def test_always_has_accountability_and_clock():
    for uc in D.use_cases():
        steps = {s["id"] for s in assess(uc["intake"]).steps}
        assert {"GC-2.1", "GC-2.3", "GC-5.2"} <= steps


def test_hooks_india_first_and_sector():
    a = assess(D.use_case("credit-lending")["intake"])
    keys = [h["src"] for h in a.hooks_india]
    assert keys[0] == "CERTDIR" and "RBI" in keys and "DPDP" in keys
    eu = assess({**D.use_case("hr-screening")["intake"]})
    assert {"EU26", "EU73"} <= {h["src"] for h in eu.hooks_global}


def test_guide_mode_keeps_engine_tier():
    i = {**D.use_case("procurement-ap")["intake"], "autonomy": "suggest", "actions": ["read_only"], "reversibility": "reversible",
         "external_connections": []}
    a = assess(i, guide_id="procurement-ap")
    assert a.tier != 3 and a.warnings
    assert [s["id"] for s in a.steps] == [s["gc"] for s in D.use_case("procurement-ap")["steps"]]


def test_invalid_intake():
    with pytest.raises(IntakeError):
        Intake(autonomy="yolo").validate()
    lenient = Intake.from_dict({"autonomy": "yolo", "actions": ["fly"]}, strict=False)
    assert lenient.autonomy == "approve_each" and lenient.actions == ["read_only"]
