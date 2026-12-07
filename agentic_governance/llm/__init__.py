"""Optional LLM layer. It only drafts the intake from free text (inferences go to assumptions[]) and writes a narrative.
Tier and controls always come from agentic_governance.rules."""
from .providers import Provider, ProviderConfig, ProviderError, get_provider, PROVIDERS
from .extract import draft_intake, heuristic_intake
from .narrative import write_narrative, guard_narrative

__all__ = ["Provider", "ProviderConfig", "ProviderError", "get_provider", "PROVIDERS",
           "draft_intake", "heuristic_intake", "write_narrative", "guard_narrative"]
