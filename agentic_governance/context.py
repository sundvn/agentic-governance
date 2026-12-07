"""Agent-type and role context: how *what kind of agent* it is and *whether you provide or deploy it*
change the risk emphasis, controls, tier floor and obligations. Deterministic, no LLM.

Agent types (NASSCOM taxonomy): coding agents; engineered agents (built with code and agentic AI
frameworks); platform agents (created via the UI facilities of AI platforms); open / ambient autonomous
agents (e.g. Hermes, OpenClaw).
Roles: provider (builds or offers the agent or platform to others), deployer (puts it into use in its own
organisation), or both. The provider/deployer split mirrors the EU AI Act (Art. 3(3) provider, Art. 3(4)
deployer) and the role an organisation records in its ISO/IEC 42001 AI management system scope.
"""
from __future__ import annotations

# ------------------------------------------------------------------ agent type
# cats: (failure category number, weight) added to the ranking; cf/gc: controls the type pins.
TYPE_PROFILE = {
    "coding": {
        "focus": "Code runs with developer privileges: sandboxing, secrets and supply chain dominate.",
        "cats": [(6, 2), (16, 2), (10, 1), (11, 1), (5, 1)],
        "cf": ["CF-4", "CF-5", "CF-6", "CF-7"],
        "gc": ["GC-4.1", "GC-1.3", "GC-10.3"],
    },
    "engineered": {
        "focus": "Custom orchestration, memory and tool wiring are yours to test, log and change-control.",
        "cats": [(7, 2), (9, 2), (1, 1), (6, 1), (12, 1)],
        "cf": ["CF-2", "CF-8", "CF-11", "CF-12"],
        "gc": ["GC-4.1", "GC-6.1", "GC-2.2"],
    },
    "platform": {
        "focus": "Easy to create, easy to sprawl: shadow agents, connector permissions and platform changes you do not control.",
        "cats": [(14, 2), (5, 2), (3, 1), (18, 1), (8, 1)],
        "cf": ["CF-1", "CF-3", "CF-7", "CF-14"],
        "gc": ["GC-1.3", "GC-8.1", "GC-3.1"],
    },
    "open": {
        "focus": "Broad, self-directed autonomy with community skills: misuse, containment and honest reporting are the main risks.",
        "cats": [(15, 3), (16, 2), (17, 2), (11, 2), (18, 1), (1, 1)],
        "cf": ["CF-2", "CF-5", "CF-6", "CF-7", "CF-9", "CF-11", "CF-13"],
        "gc": ["GC-1.3", "GC-4.3", "GC-6.2", "GC-5.3"],
    },
}


def type_floor(agent_type: str, autonomy: str, actions: set, role: str, users: str) -> list[tuple[int, str]]:
    """Tier floors that depend on agent type and role. Returns [(min_tier, why)]."""
    out = []
    if agent_type == "open":
        out.append((3, "it is an open / ambient autonomous agent (self-directed, extensible with third-party skills)"))
        trig = [w for c, w in ((autonomy == "fully_autonomous", "acts with broad discretion"),
                               ("moves_money" in actions, "moves money"), ("commits_spend" in actions, "commits spend"),
                               ("production_change" in actions, "changes production")) if c]
        if trig:
            out.append((4, "an open / ambient agent " + (", ".join(trig[:-1]) + " and " + trig[-1] if len(trig) > 1 else trig[0])))
    if agent_type == "coding" and autonomy == "fully_autonomous" and "production_change" in actions:
        out.append((3, "a coding agent can change production without per-action approval"))
    if role in ("provider", "both") and agent_type in ("platform", "open") and users != "internal_small":
        out.append((2, "as provider, failures in the agent or platform propagate to every deployer"))
    return out


AGENT_LABEL = {"coding": "coding", "engineered": "engineered", "platform": "platform", "open": "open / ambient"}
TYPE_FLAGS = {
    "coding": ["Secrets, tokens or .env files read or sent from the agent's workspace"],
    "engineered": ["Plans loop, fork or call tools outside the designed workflow"],
    "platform": ["Agents created on the platform that are not in the inventory (shadow agents)"],
    "open": ["Third-party skills or plugins installed without review", "Agent acts for goals or parties its principal did not set"],
}


# ------------------------------------------------------------------ role
# Each obligation: text, linked governance controls, sources (keys in sources.json) where accurate.
PROVIDER_DUTIES = [
    ("Technical documentation and an agent / model card: purpose, limits, tools, autonomy, evaluation results", ["GC-8.1", "GC-7.1"], ["ISO42001"]),
    ("Instructions for use and transparency to deployers: known failure modes, required oversight, log access", ["GC-9.1", "GC-3.2"], ["EU14"]),
    ("Pre-release evaluation and red-teaming; publish results deployers can rely on", ["GC-6.2"], ["CERTAUD"]),
    ("Coordinated vulnerability disclosure channel and fix timelines", ["GC-10.3"], ["FIVEEYES"]),
    ("Advance change notice to deployers for model, tool or behaviour changes", ["GC-4.1"], []),
    ("Notify deployers (and regulators where required) of incidents and serious incidents", ["GC-5.1", "GC-5.2"], ["EU73", "CERTDIR"]),
    ("Conformity assessment / certification where required (e.g. EU high-risk, ISO/IEC 42001)", ["GC-7.4", "GC-7.1"], ["EU43", "ISO42001"]),
]
DEPLOYER_DUTIES = [
    ("Use-case risk and impact assessment before go-live; record the tier", ["GC-2.1", "GC-7.2"], ["ISO42005"]),
    ("Assign competent human oversight with authority to stop the agent", ["GC-1.5", "GC-2.3"], ["EU26", "EU14"]),
    ("Tell affected people they are dealing with an AI agent and on whose behalf", ["GC-9.1"], ["EU50"]),
    ("Human access, contest and grievance redress for affected people", ["GC-9.2"], ["MEITY", "DPDP"]),
    ("Vendor due diligence and contract terms with the provider", ["GC-3.1", "GC-3.2"], ["MAS"]),
    ("Keep logs and records you control for the required retention period", ["GC-8.1", "GC-8.2"], ["EU26", "CERTDIR"]),
    ("Report incidents to regulators on the clock and inform the provider", ["GC-5.2"], ["CERTDIR", "EU26"]),
]
ROLE_FRAMING = {
    "provider": "As provider you answer for how the agent is built and what deployers are told. Under the EU AI Act a provider "
                "develops an AI system and places it on the market or puts it into service under its own name (Art. 3(3)).",
    "deployer": "As deployer you answer for how the agent is used, overseen and explained to the people it affects. Under the EU AI Act "
                "a deployer uses an AI system under its authority (Art. 3(4)); Art. 26 lists deployer duties for high-risk systems.",
    "both": "You carry both sets of duties. Under the EU AI Act a deployer that puts its name on, or substantially modifies, a "
            "system can take on provider obligations (Art. 25). Record both roles in the ISO/IEC 42001 AIMS scope.",
}
ROLE_CF = {"provider": ["CF-2", "CF-10", "CF-12"], "deployer": ["CF-3", "CF-9", "CF-10"], "both": ["CF-2", "CF-3", "CF-9", "CF-10", "CF-12"]}
# GC-9.2 (human access and redress) is no longer pinned for every deployer: people-facing controls
# (GC-9.1 to GC-9.4) apply only when external or affected persons exist (see people_facing()).
ROLE_GC = {"provider": ["GC-9.1", "GC-10.3", "GC-4.1", "GC-5.1"], "deployer": ["GC-3.1", "GC-8.1"],
           "both": ["GC-9.1", "GC-3.1", "GC-10.3", "GC-4.1"]}
PEOPLE_FACING_GC = ("GC-9.1", "GC-9.2", "GC-9.3", "GC-9.4")
PEOPLE_FACING_DUTY_GC = {"GC-9.1", "GC-9.2"}


def people_facing(i) -> bool:
    """True when people outside the operating team are affected: external users or citizens, decisions about
    people, public service delivery, or messages to people outside the organisation."""
    acts = set(i.actions)
    return (i.users_affected.startswith("external") or i.users_affected == "citizens_at_scale"
            or bool(acts & {"decisions_about_people", "public_service_delivery", "external_messages"}))


def role_obligations(role: str, eu: bool, high_risk_like: bool, facing: bool = True) -> list[dict]:
    """Obligations for the role. EU-specific items are kept only when the EU is in scope and the use looks high-risk.
    Deployer duties towards affected people (disclosure, redress) are kept only when the agent is people-facing."""
    def pack(items, who):
        out = []
        for text, gcs, srcs in items:
            if who == "Deployer" and not facing and set(gcs) <= PEOPLE_FACING_DUTY_GC:
                continue
            if srcs and all(s.startswith("EU") for s in srcs) and not eu:
                srcs = []
            if "EU high-risk" in text and not (eu and high_risk_like):
                text = text.replace("(e.g. EU high-risk, ISO/IEC 42001)", "(e.g. ISO/IEC 42001)")
            out.append({"who": who, "text": text, "gc": gcs, "src": [s for s in srcs if eu or not s.startswith("EU")]})
        return out
    if role == "provider":
        return pack(PROVIDER_DUTIES, "Provider")
    if role == "deployer":
        return pack(DEPLOYER_DUTIES, "Deployer")
    return pack(PROVIDER_DUTIES, "Provider") + pack(DEPLOYER_DUTIES, "Deployer")


# ------------------------------------------------------------------ TRUSTABLE highlights

def _reflection(tid: str, i, tier: int) -> str:
    acts, conns = set(i.actions), set(i.external_connections)
    people = bool(acts & {"decisions_about_people", "public_service_delivery"})
    prov = i.role in ("provider", "both")
    if tid == "Tp":
        if prov:
            return "Publish an agent card and instructions for use so deployers know its limits, tools and required oversight."
        if not people_facing(i):
            return "Document what the agent can see and do, and who owns it, so its users and reviewers know its limits."
        return "Tell people they are dealing with an agent and on whose behalf" + (", in every outbound message." if "external_messages" in acts else ".")
    if tid == "R":
        return f"Tier {tier} sets who may accept residual risk; express the appetite as limits the gateway can enforce."
    if tid == "U":
        if people:
            return "People affected by its outcomes get a human, a reason and a route to contest and redress."
        return "Keep users in control: clear hand-off to a human and an easy way to undo or complain."
    if tid == "S":
        if i.agent_type == "platform":
            return "Platform features and models change under you; require change notice and re-test before re-approval."
        return "Ship changes through the change register with staged rollout; earn autonomy, do not grant it."
    if tid == "Tr":
        if conns & {"external_agents", "dpi"}:
            return "Preserve correlated logs across providers and counterparties so any action can be reconstructed."
        return "Log prompts, tool calls and outcomes with one trace id so any action can be reconstructed."
    if tid == "A":
        return "A named owner answers for it; " + ("independent verification before go-live." if tier >= 4 else "internal audit tests the controls on a risk-based plan.")
    if tid == "B":
        if acts & {"moves_money", "commits_spend", "issues_credit_refund"}:
            return "Bound value, payee and velocity limits outside the model; no splitting around approval thresholds."
        if i.agent_type in ("coding", "open"):
            return "Bound tools, skills, network egress and file system with allowlists and a sandbox."
        return "Approve its boundaries (acceptable use, authorised actions, data) and enforce them technically."
    if tid == "L":
        return "Watch trajectories, KRIs and authority creep continuously; re-tier on material change."
    if tid == "E":
        if i.agent_type == "open" or i.autonomy in ("act_within_limits", "fully_autonomous"):
            return "A tested kill switch and containment playbook; people can stop it within the drill time."
        return "Approval gates sit outside the model and cannot be bypassed by the agent."
    return ""


def trustable_highlights(i, tier: int, steps: list, families: dict, top: int = 5) -> list[dict]:
    """Rank the nine TRUSTABLE elements by how strongly the selected controls and the context engage them."""
    from . import data as D
    score = {t["id"]: 0.0 for t in D.trustable()}
    for s in steps:
        for letter in families.get(s["family"], []):
            if letter in score:
                score[letter] += 1
    acts, conns = set(i.actions), set(i.external_connections)
    boost = {
        "Tp": (i.role in ("provider", "both")) * 2 + ("external_messages" in acts) * 1 + people_facing(i) * 0.5,
        "U": bool(acts & {"decisions_about_people", "public_service_delivery"}) * 2 + i.users_affected.startswith(("external", "citizens")) * 1,
        "B": bool(acts & {"moves_money", "commits_spend", "issues_credit_refund", "code_execution", "production_change"}) * 2 + (i.agent_type in ("open", "coding")) * 2,
        "E": (i.autonomy in ("act_within_limits", "fully_autonomous")) * 2 + (i.agent_type == "open") * 2,
        "Tr": bool(conns & {"external_agents", "dpi"}) * 2,
        "S": (i.agent_type == "platform") * 2 + ("production_change" in acts) * 1,
        "L": (tier >= 3) * 1 + (i.agent_type in ("engineered", "open")) * 1,
        "A": (tier >= 3) * 1,
        "R": 1,
    }
    for k, v in boost.items():
        score[k] += v
    order = [t["id"] for t in D.trustable()]
    ranked = sorted(score, key=lambda k: (-score[k], order.index(k)))[:top]
    by = {t["id"]: t for t in D.trustable()}
    return [{"id": k, "letter": by[k]["letter"], "name": by[k]["name"], "kind": by[k]["kind"],
             "line": _reflection(k, i, tier), "score": score[k]} for k in sorted(ranked, key=order.index)]
