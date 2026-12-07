import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

import pytest

from agentic_governance import assess, to_markdown
from agentic_governance import data as D
from agentic_governance.llm import ProviderError, draft_intake, guard_narrative, heuristic_intake, write_narrative
from agentic_governance.llm.providers import Provider, ProviderConfig, get_provider
from agentic_governance.redact import redact


class Fake(Provider):
    def __init__(self, reply):
        super().__init__(ProviderConfig(name="ollama", base_url="http://localhost:11434"))
        self.reply, self.seen = reply, []

    def _chat(self, system, user):
        self.seen.append(user)
        return self.reply


def test_confidential_blocks_remote():
    with pytest.raises(ProviderError):
        get_provider(ProviderConfig(name="openai", base_url="https://api.openai.com/v1", confidential=True))
    get_provider(ProviderConfig(name="openai", base_url="http://localhost:8000/v1", confidential=True))
    get_provider(ProviderConfig(name="openai", base_url="https://api.openai.com/v1", confidential=False))


def test_llm_draft_is_validated():
    reply = "Here you go:\n" + json.dumps({"name": "AP agent", "agent_type": "engineered", "autonomy": "act_within_limits",
                                           "actions": ["payments", "teleport"], "data_sensitivity": "confidential", "sector": "general",
                                           "users_affected": "external_small", "external_connections": ["third_party_apis"],
                                           "reversibility": "irreversible", "vendor_model": True, "jurisdictions": ["IN"]})
    p = Fake(reply)
    intake, info = draft_intake("pay suppliers, contact me at a@b.com", p, use_redaction=True)
    assert info["method"] == "llm:ollama" and intake.actions == ["moves_money"]   # legacy "payments" is mapped (R2-3)
    assert "a@b.com" not in p.seen[0] and "[EMAIL]" in p.seen[0]


def test_bad_llm_output_falls_back():
    intake, info = draft_intake("A coding agent that opens pull requests in our repo", Fake("not json"))
    assert info["method"] == "heuristic" and "code_execution" in intake.actions


def test_narrative_cannot_change_tier_or_controls():
    a = assess(D.use_case("citizen-dpi")["intake"])
    p = Fake("This agent is Tier 1 and needs little oversight. It needs GC-9.9 only. Independent verification of DPI limits comes first.")
    text = write_narrative(a, p)
    assert "Tier 1" not in text and "GC-9.9" not in text and "Independent verification" in text
    md = to_markdown(a, text)
    assert "Tier 4: Critical" in md
    assert guard_narrative("It is Tier 4.", a) == "It is Tier 4."


def test_heuristic_examples():
    i = heuristic_intake((ROOT / "examples" / "procurement_usecase.txt").read_text(encoding="utf-8"))
    assert set(i.actions) & {"moves_money", "commits_spend"} and assess(i).tier >= 3
    j = heuristic_intake("Citizens apply for welfare schemes; the agent fetches documents from DigiLocker")
    assert "dpi" in j.external_connections and assess(j).tier >= 3


def test_redact():
    out, counts = redact("Mail ravi@acme.in, PAN ABCDE1234F, Aadhaar 1234 5678 9012, ip 10.0.0.1, client Acme Corp", ["Acme Corp"])
    for s in ["ravi@acme.in", "ABCDE1234F", "1234 5678 9012", "10.0.0.1", "Acme Corp"]:
        assert s not in out
    assert counts["TERM-1"] == 1
