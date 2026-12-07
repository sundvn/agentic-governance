"""Intake schema: the facts about a use case that drive the rules engine."""
from __future__ import annotations

from dataclasses import asdict, dataclass, field, fields
from typing import Any

from .text import fit_text

AGENT_TYPES = {
    "coding": "Coding agent",
    "engineered": "Engineered agent (built with code and agentic AI frameworks)",
    "platform": "Platform agent (created via the UI of an AI platform)",
    "open": "Open / ambient autonomous agent (e.g. Hermes, OpenClaw)",
}
AGENT_TYPES_SHORT = {"coding": "Coding", "engineered": "Engineered", "platform": "Platform", "open": "Open / ambient"}
ROLES = {
    "deployer": "Deployer: puts the agent into use in its own organisation",
    "provider": "Provider: builds or offers the agent or agent platform to others",
    "both": "Both: builds the agent and also deploys it (in-house or for others)",
}
AUTONOMY = {
    "suggest": "Suggests only; a person acts",
    "approve_each": "Acts after a person approves each action",
    "act_within_limits": "Acts on its own within set limits",
    "fully_autonomous": "Acts on its own with broad discretion",
}
ACTIONS = {
    "read_only": "Reads and summarises only",
    "write_internal": "Writes to internal systems or records",
    "external_messages": "Sends messages to people outside the organisation",
    "code_execution": "Runs code or commands",
    "production_change": "Changes production systems",
    "commits_spend": "Commits spend: raises purchase orders, places bids, accepts quotes or contracts",
    "issues_credit_refund": "Issues credits, refunds or goodwill adjustments to customers",
    "moves_money": "Moves money: pays out, transfers or charges a card or account",
    "decisions_about_people": "Makes or shapes decisions about people (hiring, credit, claims, benefits)",
    "public_service_delivery": "Delivers public services to citizens",
}
DATA_SENSITIVITY = {
    "public": "Public data only",
    "internal": "Internal, non-personal",
    "confidential": "Confidential business data",
    "personal": "Personal data",
    "sensitive_personal": "Sensitive personal data (health, financial, biometric, children)",
}
SECTORS = {
    "general": "General / cross-industry",
    "technology": "Technology / IT",
    "bfsi": "Banking, financial services (BFSI)",
    "insurance": "Insurance",
    "health": "Health",
    "hr": "HR / employment",
    "public_sector": "Public sector / government",
    "telecom": "Telecom",
    "manufacturing": "Manufacturing",
    "energy_utilities": "Energy and utilities",
    "retail": "Retail and consumer goods",
    "pharma_life_sciences": "Pharma and life sciences",
    "education": "Education",
    "critical_infrastructure": "Other critical infrastructure (transport, water, defence); set operates_critical_function separately",
}
# Legacy action names accepted on input and mapped to the current ones (R2-3: payments split into three).
ACTION_ALIASES = {"payments": "moves_money"}
MONEY_ACTIONS = ("commits_spend", "issues_credit_refund", "moves_money")
# Business domain or function (R2-1): what the agent does, independent of its shape. Used to pick a reference guide.
DOMAINS = {
    "customer_service": "Customer service and support",
    "software_delivery": "Software delivery (coding, data pipelines, patching, CI/CD)",
    "procurement_finance": "Procurement, accounts payable and finance operations",
    "hr_people": "HR, recruitment and employee services",
    "credit_lending": "Credit and lending decisions",
    "insurance_claims": "Insurance claims",
    "it_operations": "IT operations and service management",
    "security_operations": "Security operations (SOC, incident response)",
    "research_knowledge": "Research and knowledge work",
    "sales_marketing": "Sales and marketing",
    "public_services": "Public services to citizens",
    "clinical_care": "Clinical care and healthcare delivery",
    "drug_safety": "Drug safety and pharmacovigilance",
    "energy_operations": "Energy, facilities and trading operations",
    "personal_assistant": "Personal or executive assistant",
    "other": "Other",
}
# Signals of an open / ambient agent (R2-4). Tested before the build method.
AMBIENT = {
    "always_on": "Always on: runs continuously or around the clock",
    "self_initiated": "Starts its own tasks or acts when it judges fit, without a request",
    "standing_goals": "Has standing or open-ended goals it pursues and adapts over time",
    "open_channels": "Works over open channels (email, messaging, other people's agents)",
    "marketplace_skills": "Installs skills, plugins or tools from a public marketplace",
}
MAX_ASSUMPTIONS, ASSUMPTION_CHARS = 5, 200
USERS = {
    "internal_small": "A small internal team",
    "internal_large": "Many internal users",
    "external_small": "A limited set of external parties",
    "external_large": "Many customers or members of the public",
    "citizens_at_scale": "Citizens at population scale",
}
CONNECTIONS = {
    "internet": "Open internet / web",
    "third_party_apis": "Third-party APIs or SaaS",
    "external_agents": "Other organisations' agents",
    "dpi": "Digital public infrastructure (e.g. Aadhaar, UPI, DigiLocker, Account Aggregator)",
}
REVERSIBILITY = {
    "reversible": "Easily reversed",
    "partly_reversible": "Partly reversible or can be stopped",
    "irreversible": "Hard or impossible to reverse",
}
INTERACTION = {
    "agent_to_agent": "Agent-to-agent: works with other agents or automated counterparties",
    "agent_to_business": "Agent-to-business: works inside or between organisations' processes",
    "agent_to_consumer": "Agent-to-consumer: deals with or decides about individual people",
}
DIMENSION_CODES = [f"D{n}" for n in range(1, 11)]
CAPABILITY_KEYS = ("autonomy", "actions", "reversibility", "data_sensitivity", "users_affected", "external_connections")
JURISDICTIONS = {"IN": "India", "EU": "European Union", "SG": "Singapore", "HK": "Hong Kong SAR", "US": "United States", "UK": "United Kingdom"}

CHOICES = {
    "agent_type": AGENT_TYPES,
    "role": ROLES,
    "autonomy": AUTONOMY,
    "data_sensitivity": DATA_SENSITIVITY,
    "sector": SECTORS,
    "users_affected": USERS,
    "reversibility": REVERSIBILITY,
}
MULTI = {"actions": ACTIONS, "external_connections": CONNECTIONS, "jurisdictions": JURISDICTIONS, "interaction_setting": INTERACTION,
         "ambient_signals": AMBIENT}


def normalize_actions(acts) -> list:
    """Map legacy action names (payments) to the current ones, keeping order and dropping duplicates."""
    out = []
    for a in acts or []:
        a = ACTION_ALIASES.get(a, a)
        if a not in out:
            out.append(a)
    return out


def is_ambient(signals) -> bool:
    """The open / ambient test (R2-4): at least two signals, one of them always-on or marketplace skills."""
    s = set(signals or [])
    return len(s) >= 2 and bool(s & {"always_on", "marketplace_skills"})


class IntakeError(ValueError):
    pass


def fit_assumptions(xs: list) -> list:
    """At most MAX_ASSUMPTIONS assumptions of up to ASSUMPTION_CHARS characters, shortened at a sentence or clause
    boundary (never mid-word, never with an ellipsis)."""
    out = []
    for x in xs or []:
        t = fit_text(str(x), ASSUMPTION_CHARS)
        if t and t not in out:
            out.append(t)
    return out[:MAX_ASSUMPTIONS]


@dataclass
class Intake:
    name: str = "Unnamed use case"
    description: str = ""
    agent_type: str = "engineered"
    role: str = "deployer"
    autonomy: str = "approve_each"
    actions: list[str] = field(default_factory=lambda: ["read_only"])
    data_sensitivity: str = "internal"
    sector: str = "general"
    users_affected: str = "internal_small"
    external_connections: list[str] = field(default_factory=list)
    reversibility: str = "reversible"
    vendor_model: bool = True
    jurisdictions: list[str] = field(default_factory=lambda: ["IN"])
    # Things an LLM (or the heuristic) inferred rather than read in the user's text. Rendered as
    # "Assumptions to confirm"; never restated as the user's input.
    assumptions: list[str] = field(default_factory=list)
    # The user's original free text, verbatim. Kept for the JSON export / audit only; it is not
    # rendered in the Markdown, HTML or PDF reports and is not sent to an LLM by the narrative step.
    source_text: str = ""
    # D1-D10 scores (0-3) given explicitly (e.g. proposed by the LLM with an evidence quote and confirmed by the
    # user). Missing dimensions are derived from the fields above; see agentic_governance.dimensions.
    dimensions: dict = field(default_factory=dict)
    dimension_rationale: dict = field(default_factory=dict)   # {Dn: short reason}
    dimension_evidence: dict = field(default_factory=dict)    # {Dn: verbatim quote from the source text}
    interaction_setting: list[str] = field(default_factory=list)  # derived when empty
    # Per-capability tiering (behind a flag): [{name, autonomy?, actions?, reversibility?, ...}]
    capabilities: list = field(default_factory=list)
    # R2-2: the agent controls or materially affects an essential service (grid or network operations, not a
    # customer-care bot for a utility or telco). With acting autonomy this sets the Tier 4 minimum.
    operates_critical_function: bool = False
    # R2-3: optional per-action limits for money actions: {action: {"limit": 25000, "currency": "USD", "per": "PO"}}
    money_limits: dict = field(default_factory=dict)
    domain: str = ""                     # R2-1: business domain / function (DOMAINS); inferred from the text when empty
    ambient_signals: list[str] = field(default_factory=list)   # R2-4: open / ambient signals found in the text
    agent_type_reason: str = ""          # R2-4: why this agent type (evidence from the text, or the rule that set it)

    def validate(self) -> "Intake":
        errs = []
        if isinstance(self.actions, list):
            self.actions = normalize_actions(self.actions)
        if isinstance(self.capabilities, list):
            for c in self.capabilities:
                if isinstance(c, dict) and isinstance(c.get("actions"), list):
                    c["actions"] = normalize_actions(c["actions"])
        for k, allowed in CHOICES.items():
            if getattr(self, k) not in allowed:
                errs.append(f"{k}={getattr(self, k)!r} not in {sorted(allowed)}")
        for k, allowed in MULTI.items():
            bad = [v for v in getattr(self, k) if v not in allowed]
            if bad:
                errs.append(f"{k} has unknown values {bad}; allowed {sorted(allowed)}")
        if not self.actions:
            errs.append("actions must not be empty")
        if self.domain and self.domain not in DOMAINS:
            errs.append(f"domain={self.domain!r} not in {sorted(DOMAINS)}")
        if not isinstance(self.money_limits, dict):
            errs.append("money_limits must be an object {action: {limit, currency, per}}")
        else:
            for k, v in self.money_limits.items():
                if k not in MONEY_ACTIONS or not isinstance(v, dict) or not isinstance(v.get("limit"), (int, float)) \
                        or isinstance(v.get("limit"), bool) or v["limit"] < 0:
                    errs.append(f"money_limits[{k!r}]: use one of {list(MONEY_ACTIONS)} with a non-negative numeric limit")
        if not isinstance(self.operates_critical_function, bool):
            errs.append("operates_critical_function must be true or false")
        if not isinstance(self.assumptions, list) or not all(isinstance(x, str) for x in self.assumptions):
            errs.append("assumptions must be a list of strings")
        if not isinstance(self.dimensions, dict):
            errs.append("dimensions must be an object {D1..D10: 0-3}")
        else:
            for k, v in self.dimensions.items():
                if k not in DIMENSION_CODES or not isinstance(v, int) or isinstance(v, bool) or not 0 <= v <= 3:
                    errs.append(f"dimensions[{k!r}]={v!r}: use D1..D10 with an integer 0-3")
        for name in ("dimension_rationale", "dimension_evidence"):
            if not isinstance(getattr(self, name), dict):
                errs.append(f"{name} must be an object {{Dn: text}}")
        if not isinstance(self.capabilities, list) or not all(isinstance(c, dict) and c.get("name") for c in self.capabilities):
            errs.append("capabilities must be a list of objects with a name")
        else:
            for c in self.capabilities:
                for k in CAPABILITY_KEYS:
                    if k not in c:
                        continue
                    allowed = CHOICES.get(k) or MULTI.get(k)
                    vals = c[k] if isinstance(c[k], list) else [c[k]]
                    bad = [v for v in vals if v not in allowed]
                    if bad:
                        errs.append(f"capability {c['name']!r}: {k} has unknown values {bad}")
        if errs:
            raise IntakeError("; ".join(errs))
        return self

    def to_dict(self) -> dict:
        return asdict(self)

    @classmethod
    def from_dict(cls, d: dict[str, Any], strict: bool = True) -> "Intake":
        """Build an Intake. strict=False drops unknown values (used for LLM drafts) instead of failing."""
        known = {f.name for f in fields(cls)}
        kw = {k: v for k, v in d.items() if k in known}
        for k in MULTI:
            if k in kw and isinstance(kw[k], str):
                kw[k] = [x.strip() for x in kw[k].split(",") if x.strip()]
        if isinstance(kw.get("assumptions"), str):
            kw["assumptions"] = [kw["assumptions"]] if kw["assumptions"].strip() else []
        if "vendor_model" in kw and isinstance(kw["vendor_model"], str):
            kw["vendor_model"] = kw["vendor_model"].strip().lower() in ("true", "yes", "1", "y")
        if "actions" in kw and isinstance(kw["actions"], list):
            kw["actions"] = normalize_actions(kw["actions"])
        if isinstance(kw.get("money_limits"), dict):
            kw["money_limits"] = {ACTION_ALIASES.get(k, k): v for k, v in kw["money_limits"].items()}
        # Legacy intakes: sector critical_infrastructure used to imply operating a critical function.
        if kw.get("sector") == "critical_infrastructure" and "operates_critical_function" not in kw:
            kw["operates_critical_function"] = True
        if isinstance(kw.get("operates_critical_function"), str):
            kw["operates_critical_function"] = kw["operates_critical_function"].strip().lower() in ("true", "yes", "1", "y")
        obj = cls(**kw)
        obj.assumptions = fit_assumptions(obj.assumptions) if isinstance(obj.assumptions, list) else obj.assumptions
        if not strict:
            default = cls()
            for k, allowed in CHOICES.items():
                if getattr(obj, k) not in allowed:
                    setattr(obj, k, getattr(default, k))
            for k, allowed in MULTI.items():
                setattr(obj, k, [v for v in getattr(obj, k) if v in allowed])
            if not obj.actions:
                obj.actions = ["read_only"]
            if not obj.jurisdictions:
                obj.jurisdictions = ["IN"]
            if obj.domain not in DOMAINS:
                obj.domain = ""
            obj.agent_type_reason = fit_text(str(obj.agent_type_reason or ""), 200)
            lim = obj.money_limits if isinstance(obj.money_limits, dict) else {}
            ml = {}
            for k, v in lim.items():
                if k in MONEY_ACTIONS and isinstance(v, dict):
                    try:
                        n = float(v.get("limit"))
                    except (TypeError, ValueError):
                        continue
                    if n >= 0:
                        ml[k] = {"limit": n, "currency": str(v.get("currency") or "USD").upper()[:3],
                                 **({"per": str(v["per"])[:30]} if v.get("per") else {})}
            obj.money_limits = ml
            obj.source_text = obj.source_text if isinstance(obj.source_text, str) else ""
            dims = obj.dimensions if isinstance(obj.dimensions, dict) else {}
            clean = {}
            for k, v in dims.items():
                try:
                    n = int(v)
                except (TypeError, ValueError):
                    continue
                if k in DIMENSION_CODES and 0 <= n <= 3:
                    clean[k] = n
            obj.dimensions = clean
            for name in ("dimension_rationale", "dimension_evidence"):
                val = getattr(obj, name)
                setattr(obj, name, {k: fit_text(str(t), 240) for k, t in (val.items() if isinstance(val, dict) else [])
                                    if k in DIMENSION_CODES and str(t).strip()})
            caps = []
            for c in obj.capabilities if isinstance(obj.capabilities, list) else []:
                if not isinstance(c, dict) or not c.get("name"):
                    continue
                cc = {"name": str(c["name"])[:80]}
                for k in CAPABILITY_KEYS:
                    if k in c:
                        allowed = CHOICES.get(k) or MULTI.get(k)
                        if isinstance(c[k], list):
                            vals = [v for v in c[k] if v in allowed]
                            if vals:
                                cc[k] = vals
                        elif c[k] in allowed:
                            cc[k] = c[k]
                caps.append(cc)
            obj.capabilities = caps[:8]
        return obj.validate()


def schema_for_prompt() -> str:
    """Compact description of the schema for LLM extraction prompts."""
    lines = ['Return JSON with keys: name, description (a neutral summary that restates only facts in the text), assumptions,']
    for k, allowed in CHOICES.items():
        lines.append(f'  {k}: one of {list(allowed)}')
    for k, allowed in MULTI.items():
        lines.append(f'  {k}: list of {list(allowed)}')
    lines.append('  vendor_model: true if a third-party model or agent platform is used, else false')
    lines.append('  agent_type: decide open FIRST. open = open / ambient agent: always on, starts its own tasks, pursues standing '
                 'goals, works over open channels or installs marketplace skills (e.g. Hermes, OpenClaw, an always-on personal '
                 'or security agent), whatever it is built with. Only if it is not open: coding = coding agents; engineered = '
                 'built with code and agentic AI frameworks; platform = created via the UI of an AI platform')
    lines.append('  agent_type_reason: one short sentence quoting the words that decided the agent type')
    lines.append('  domain: the business function, one of ' + str(list(DOMAINS)))
    lines.append('  operates_critical_function: true ONLY when the agent controls or materially affects an essential service '
                 '(grid, network or plant operations, power trading, water, transport); false for customer service, billing '
                 'or back-office agents of a telco or utility')
    lines.append('  money_limits: object {commits_spend|issues_credit_refund|moves_money: {limit: number, currency: ISO code, '
                 'per: e.g. "PO", "day", "claim"}} for every limit the text states; omit when no limit is stated')
    lines.append('  role: provider = builds or offers the agent or platform to others; deployer = uses it in its own organisation; both')
    lines.append('  dimensions: optional object {D1..D10: 0-3} for the NASSCOM contextual risk dimensions (D1 autonomy, D2 impact, '
                 'D3 reversibility, D4 scale, D5 user exposure, D6 data, D7 tools, D8 environment, D9 sector, D10 consequences); '
                 'include only dimensions the text gives evidence for')
    lines.append('  dimension_evidence: object {Dn: a short verbatim quote from the text}; REQUIRED for every dimension you score 2 or 3 '
                 '(a score of 2 or 3 without a quote from the text is discarded)')
    lines.append('  dimension_rationale: object {Dn: one short reason}')
    lines.append('  interaction_setting: list of agent_to_agent, agent_to_business, agent_to_consumer (who the agent deals with)')
    lines.append(f'  assumptions: at most {MAX_ASSUMPTIONS} strings of at most {int(ASSUMPTION_CHARS * 0.85)} characters, each '
                 '"field = value: reason", one per value you chose without direct evidence in the text; empty list if every '
                 'value is supported by the text')
    return "\n".join(lines)
