"""'How this is scored': a plain description of the method in rules.py and context.py, built from the
same constants so the note cannot drift from the engine. Used in page 2 of the report, SCORING.md,
the README and the playground."""
from __future__ import annotations

from .rules import THRESHOLDS, W_ACTION, W_AUTONOMY, W_CONN, W_DATA, W_REV, W_SECTOR, W_USERS

TITLE = "How this is scored"

INTRO = ("A simplified seven-factor version of the 10 contextual risk dimensions in the NASSCOM tiering. The engine is "
         "deterministic: the same intake always gives the same result, and an LLM (if used) never changes the tier or the controls.")


def _levels(weights: dict, labels: dict) -> str:
    groups: dict[int, list[str]] = {}
    for k, v in weights.items():
        groups.setdefault(v, []).append(labels.get(k, k))
    return "; ".join(f"{' / '.join(names)} {pts}" for pts, names in sorted(groups.items()))


AUT_L = {"suggest": "suggests", "approve_each": "approve each", "act_within_limits": "within limits", "fully_autonomous": "broad discretion"}
ACT_L = {"read_only": "read only", "write_internal": "write internal", "external_messages": "external messages",
         "code_execution": "run code", "production_change": "change production", "payments": "payments",
         "decisions_about_people": "decisions on people", "public_service_delivery": "public services"}
DATA_L = {"public": "public", "internal": "internal", "confidential": "confidential", "personal": "personal", "sensitive_personal": "sensitive"}
SEC_L = {"general": "general", "technology": "technology", "hr": "HR", "bfsi": "BFSI", "insurance": "insurance", "health": "health",
         "public_sector": "public sector", "critical_infrastructure": "critical infrastructure"}
USR_L = {"internal_small": "small team", "internal_large": "many internal", "external_small": "few external",
         "external_large": "public / customers", "citizens_at_scale": "citizens at scale"}
CON_L = {"internet": "web", "third_party_apis": "third-party APIs", "external_agents": "external agents", "dpi": "DPI"}
REV_L = {"reversible": "reversible", "partly_reversible": "partly", "irreversible": "irreversible"}


def factor_rows() -> list[tuple[str, str, int]]:
    """(factor, levels -> points, max points)."""
    rows = [
        ("Autonomy", _levels(W_AUTONOMY, AUT_L), max(W_AUTONOMY.values())),
        ("Tools & actions (highest selected)", _levels(W_ACTION, ACT_L), max(W_ACTION.values())),
        ("Data sensitivity", _levels(W_DATA, DATA_L), max(W_DATA.values())),
        ("Sector", _levels(W_SECTOR, SEC_L), max(W_SECTOR.values())),
        ("Users affected", _levels(W_USERS, USR_L), max(W_USERS.values())),
        ("External / DPI (highest selected)", "none 0; " + _levels(W_CONN, CON_L), max(W_CONN.values())),
        ("Reversibility", _levels(W_REV, REV_L), max(W_REV.values())),
    ]
    return rows


def max_score() -> int:
    return sum(r[2] for r in factor_rows())


def cutoffs() -> str:
    lo, parts = 0, []
    for lim, t in THRESHOLDS:
        parts.append(f"{lo}-{lim} Tier {t}")
        lo = lim + 1
    parts.append(f"{lo}-{max_score()} Tier 4")
    return ", ".join(parts)


FLOORS = [
    "Decisions about people, or any DPI connection: at least Tier 3.",
    "Irreversible actions without per-action approval: at least Tier 3.",
    "Autonomous action in critical infrastructure, payments with broad discretion, or acting for citizens at scale through DPI: Tier 4.",
    "Open / ambient agents: at least Tier 3, and Tier 4 with broad discretion or on payments or production.",
    "Coding agents that change production with broad discretion: at least Tier 3.",
    "Providers of platform or open / ambient agents used beyond a small internal team: at least Tier 2.",
]

METHOD = [
    ("Top risks", "Each of the 18 failure categories starts at 0, with Governance & Oversight and Instruction & Goal at +1. "
                  "Points are added by triggers (autonomy, each tool or action, personal data, external agents, DPI, web or APIs, "
                  "third-party model), by the agent type (e.g. open / ambient adds weaponisation, containment, deception) and by the role "
                  "(provider adds capability, honest reporting and governance; deployer adds human oversight and outcome). The six highest are shown."),
    ("Governance controls (GC)", "A control is eligible when your tier reaches its minimum tier; some depend instead on a condition (vendor use, "
                                 "personal data, DPI, EU high-risk use); people-facing ones (GC-9.x) only when people outside the team are affected. Agent-type and role controls are added. "
                                 "The must-have list (5 / 7 / 8 / 9 steps for Tiers 1-4) starts with GC-2.1, GC-2.3 and GC-5.2 "
                                 "(plus GC-6.3 at Tier 4), then two agent-type and two role controls, then controls for each tool, action or "
                                 "connection, then the eligible controls that overlap most with the top risks. Of the rest, the 8 closest to the top risks are shown as also applying (all in JSON)."),
    ("Technical controls (CF)", "The CF families linked to the selected GC steps, plus CF-1 and CF-10 always, CF-9 and CF-11 when the "
                                "agent acts on its own or at Tier 3+, CF-3 and CF-8 for write, production, money or people actions, CF-4 to CF-7 for code, "
                                "CF-6 for web or DPI, CF-2 for external agents or DPI, CF-12 and CF-13 at Tier 3+, and the agent-type and role sets. "
                                "Families a use-case trait triggers are marked elevated and listed first; the rest are baseline."),
    ("TRUSTABLE highlights", "Each selected GC step adds 1 to the TRUSTABLE elements of its family. Context adds more (e.g. provider "
                             "role raises Transparent, autonomy raises Enforceable & Intervenable). The five highest are shown in TRUSTABLE order."),
]


def as_markdown() -> str:
    L = [f"## {TITLE}", "", INTRO, "", "| Factor | Levels and points | Max |", "|---|---|---|"]
    L += [f"| {f} | {lv} | {mx} |" for f, lv, mx in factor_rows()]
    L += ["", f"**Score** = sum of the seven factors, 0-{max_score()}. **Tier cut-offs:** {cutoffs()}.", "",
          "**Minimum tiers** (applied after the score; the higher tier wins):", ""]
    L += [f"- {x}" for x in FLOORS]
    L += [""] + [f"- **{h}.** {b}" for h, b in METHOD]
    L += ["- **Reference use cases.** With a curated guide selected, its steps, owners and hooks are used; the tier still comes "
          "from the engine and the report warns if they differ. Otherwise the closest guide is named only when its similarity is "
          "0.5 or more (generic read / write actions are ignored; distinctive actions, the riskiest action, agent type, sector and "
          "who is affected weigh most); below that the report says there is no close reference guide.",
          "- **EU AI Act Annex III.** With the EU in scope, an intake that places the use in employment (4(a)/(b)), credit scoring "
          "(5(b)) or public benefits (5(a)) is stated as high-risk with the Art. 26 deployer duties; insurance (5(c), life and "
          "health pricing only) stays conditional.", ""]
    return "\n".join(L)
