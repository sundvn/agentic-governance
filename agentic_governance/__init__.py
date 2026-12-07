"""agentic_governance: deterministic two-page governance reports for agentic AI use cases.

Tier, controls, owners, cadence and regulatory hooks come from a rules engine over data
synced from GovernanceControlsPage.tsx. An optional LLM layer only (1) drafts the intake
from free text for the user to confirm and (2) writes a narrative around the result.
"""
from .intake import Intake, IntakeError
from .rules import Assessment, assess
from .report import to_markdown, to_html
from . import data
from . import policy

__all__ = ["Intake", "IntakeError", "Assessment", "assess", "to_markdown", "to_html", "data", "policy"]
__version__ = "0.6.0"
