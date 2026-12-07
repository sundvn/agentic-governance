"""Write the synthetic recorded LLM responses used by FixtureProvider (one per fixture: 10 guides + 6 cases + 13 v2 cases).

These are NOT live LLM output: they are built from each intake with templates so the golden tests and
scripts/eval_cases.py can run offline. A few fixtures carry deliberate faults (unknown ids, unselected ids,
over-length text, a wrong tier, mandatory drops) to exercise the validator. Re-run after engine changes:
    python tests/fixtures/llm/make_fixtures.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2]))

from agentic_governance import data as D  # noqa: E402
from agentic_governance.evaluation import assess_fixture, fixtures  # noqa: E402
from agentic_governance.llm.fixture_provider import slug  # noqa: E402

ACT = {"moves_money": "moves money", "commits_spend": "commits spend", "issues_credit_refund": "issues credits", "decisions_about_people": "shapes decisions about people",
       "public_service_delivery": "delivers public services", "production_change": "changes production systems",
       "code_execution": "runs code and commands", "external_messages": "messages people outside the organisation",
       "write_internal": "updates internal records", "read_only": "reads and summarises information"}
ORDER = ["moves_money", "commits_spend", "issues_credit_refund", "decisions_about_people", "public_service_delivery", "production_change", "code_execution",
         "external_messages", "write_internal", "read_only"]
WHO = {"internal_small": "the small internal team using it", "internal_large": "staff across the organisation",
       "external_small": "the partners it deals with", "external_large": "customers and members of the public",
       "citizens_at_scale": "citizens at population scale"}
SYS = {"dpi": "the DPI rails", "external_agents": "other organisations' agents", "third_party_apis": "third-party APIs",
       "internet": "the open web"}
GC_T = {
    "GC-1": "Write down what the {uc} may and may not do when it {act}, and which uses are out of bounds for {who}.",
    "GC-2": "Name one accountable owner for the {uc}; that person signs the go-live gate and answers for how it {act}.",
    "GC-3": "Check the vendor terms behind the {uc}: logs you can export, notice of model changes and who pays when it errs on {sys}.",
    "GC-4": "Treat any new tool, prompt or model behind the {uc} as a change that needs re-approval before it {act} again.",
    "GC-5": "Map which regulator clock starts if the {uc} misbehaves on {sys}, and who files within that window.",
    "GC-6": "Test the {uc}'s controls before go-live: try to make it act outside its limits when it {act}.",
    "GC-7": "Record an impact assessment for the {uc} covering {who} and keep it with the go-live decision.",
    "GC-8": "Keep the {uc}'s prompts, tool calls and outcomes long enough to reconstruct any decision for {who}.",
    "GC-9": "Tell {who} when the {uc} is involved and give them a fast route to a person and to contest an outcome.",
    "GC-10": "Verify the identity and limits of {sys} before the {uc} transacts with them, and share incident signals.",
}
GC_C = {
    "GC-1.1": "Get a board-level mandate that covers the {uc} and what it may do when it {act}.",
    "GC-1.2": "Set limits the {uc} cannot exceed when it {act} (value, volume, scope), and who may raise them.",
    "GC-1.3": "List what the {uc} must never do for {who} and find any copies running outside the register.",
    "GC-1.4": "Review the {uc}'s impact on {who} before launch, including who could be treated unfairly.",
    "GC-1.5": "Train the people overseeing the {uc} to spot when it {act} wrongly and to stop it.",
    "GC-2.1": "Name the owner of the {uc}, record its intake and confirm the tier before it {act}.",
    "GC-2.2": "Split building, checking and auditing of the {uc} across the three lines.",
    "GC-2.3": "Make the go-live of the {uc} a signed decision by the risk-acceptance authority for its tier.",
    "GC-2.4": "Log any exception granted to the {uc} with an owner and an expiry date.",
    "GC-2.5": "Report the {uc}'s key risk indicators to the board on the tier's cadence.",
    "GC-3.1": "Check the vendors and components behind the {uc} before it connects to {sys}.",
    "GC-3.2": "Put log export, change notice and liability for the {uc}'s errors into the contracts.",
    "GC-3.3": "Watch the vendors behind the {uc} and be ready to limit, suspend or replace them.",
    "GC-3.4": "Check whether insurance covers losses the {uc} could cause when it {act}.",
    "GC-4.1": "Register every material change to the {uc} and re-approve before it {act} again.",
    "GC-4.2": "Review whether the {uc} has quietly gained more authority than approved.",
    "GC-4.3": "Roll the {uc} out in stages, widening what it may do only as evidence builds.",
    "GC-5.1": "Define what counts as an incident for the {uc} and who escalates it.",
    "GC-5.2": "Map which regulator clocks start if the {uc} misbehaves on {sys}, and who files.",
    "GC-5.3": "Report any action the {uc} takes outside its approved scope, even if harmless.",
    "GC-5.4": "After any incident with the {uc}, review the cause and decide what to disclose to {who}.",
    "GC-6.1": "Include the {uc} in internal audit's plan at a depth set by its tier.",
    "GC-6.2": "Test that the {uc}'s limits, approvals and kill switch actually work.",
    "GC-6.3": "Have an independent party verify the {uc}'s controls before go-live.",
    "GC-6.4": "Verify independently that the {uc} cannot exceed its limits on {sys}.",
    "GC-7.1": "Bring the {uc} under the AI management system and its review cycle.",
    "GC-7.2": "Record an impact assessment for the {uc} covering {who}.",
    "GC-7.3": "Align the {uc} with the existing security and privacy management controls.",
    "GC-7.4": "Check whether the {uc} needs a conformity assessment before it {act}.",
    "GC-8.1": "Keep an inventory record for the {uc}: owner, purpose, tools, tier and approvals.",
    "GC-8.2": "Set how long the {uc}'s logs and decisions are kept, and when they are deleted.",
    "GC-8.3": "Preserve logs from every provider the {uc} touches on {sys}, linked by one trace.",
    "GC-9.1": "Tell {who} when the {uc} is involved and on whose behalf it acts.",
    "GC-9.2": "Give {who} a fast route to a person and a way to contest what the {uc} decided.",
    "GC-9.3": "Collect consent and honour data-principal rights for the data the {uc} uses.",
    "GC-9.4": "Plan how {who} are put right if the {uc} harms them.",
    "GC-10.1": "Verify the identity and limits of {sys} before the {uc} transacts with them.",
    "GC-10.2": "Share incident and threat signals about the {uc} with sector peers.",
    "GC-10.3": "Publish how outsiders can report vulnerabilities in the {uc}.",
    "GC-10.4": "Take part in sector-level discovery of vulnerabilities affecting agents like the {uc}.",
}
CF_T = {
    "CF-1": "Register the {uc} with its owner, purpose, tools and tier; nothing unregistered reaches {sys}.",
    "CF-2": "Give the {uc} its own credentialed identity so every call to {sys} is attributable.",
    "CF-3": "Scope the {uc}'s credentials to the task: short-lived tokens, no standing access beyond what it needs.",
    "CF-4": "Keep keys for {sys} out of the {uc}'s prompts and memory; inject them at call time only.",
    "CF-5": "Run the {uc}'s code in a sandbox with no route to production data unless approved.",
    "CF-6": "Allow the {uc} to reach only the endpoints it needs; block everything else by default.",
    "CF-7": "Allow-list the tools and skills the {uc} may load; review any new one before use.",
    "CF-8": "Check each action the {uc} takes against policy at the gateway before it {act}.",
    "CF-9": "Put a human approval in front of the {uc}'s high-impact steps, sized to its tier.",
    "CF-10": "Log the {uc}'s inputs, tool calls and outputs with one trace id across {sys}.",
    "CF-11": "Watch the {uc}'s live behaviour for drift, loops or out-of-scope actions and alert the owner.",
    "CF-12": "Red-team the {uc} with realistic attacks on how it {act} before each release.",
    "CF-13": "Prepare a kill switch and playbook so the {uc} can be stopped within minutes.",
    "CF-14": "When the {uc} is retired, revoke its access to {sys} and keep its records as required.",
}


def facts(a) -> dict:
    i = a.intake
    act = next(x for x in ORDER if x in i["actions"])
    conns = [SYS[c] for c in i["external_connections"]] or ["internal systems"]
    uc = i["name"].split("(")[0].strip()
    uc = uc[0].lower() + uc[1:] if uc and not uc[:2].isupper() else uc
    return {"uc": uc[:60], "act": ACT[act], "who": WHO[i["users_affected"]], "sys": " and ".join(conns[:2])}


def response(n: int, a) -> dict:
    f = facts(a)
    desc = a.intake.get("description", "")
    quote = " ".join(desc.split()[:8])
    controls = []
    for s in a.steps:
        controls.append({"id": s["id"], "contextual_text": GC_C.get(s["id"], GC_T[s["family"]]).format(**f),
                         "why_here": f"It {f['act']} for {f['who']}."[:118], "evidence": quote})
    for c in a.cf:
        controls.append({"id": c["code"], "contextual_text": CF_T[c["code"]].format(**f), "why_here": c.get("why", "")[:110]})
    selected = {s["id"] for s in a.steps} | {x["id"] for x in a.also_applies}
    spare = [c["id"] for c in D.controls() if c["id"] not in selected]
    proposals = {"add": [], "drop": []}
    if spare and n % 3 == 0:
        proposals["add"].append({"id": spare[0], "reason": f"Worth a look given how the {f['uc']} {f['act']}."})
    if n % 4 == 1:
        proposals["drop"].append({"id": "GC-2.1", "reason": "Ownership seems covered elsewhere."})
    non_mand = [s["id"] for s in a.steps if s["id"] not in {"GC-2.1", "GC-2.3", "GC-5.2", "GC-6.3"}]
    if n % 4 == 2 and non_mand:
        proposals["drop"].append({"id": non_mand[-1], "reason": "May duplicate an existing process."})
    if n == 4:   # faults for the validator
        controls.append({"id": "GC-11.9", "contextual_text": "Not a real control."})
        controls.append({"id": spare[1] if len(spare) > 1 else "GC-1.1", "contextual_text": "Not selected for this use case."})
        controls[0]["contextual_text"] = controls[0]["contextual_text"] + " " + "It must also be reviewed every quarter by the committee and recorded. " * 4
        controls[1]["contextual_text"] = f"This is a Tier {1 if a.tier != 1 else 2} matter only. " + controls[1]["contextual_text"]
        proposals["add"].append({"id": "GC-99.1", "reason": "Invented."})
    owner = {"bfsi": "Head of Credit Risk", "hr": "Head of Talent Acquisition", "insurance": "Head of Claims",
             "public_sector": "Programme head (named official)", "technology": "Engineering manager for the service",
             "health": "Clinical safety officer", "telecom": "Head of Customer Care",
             "manufacturing": "Head of Procurement", "energy_utilities": "Head of Energy Operations",
             "pharma_life_sciences": "Qualified Person for Pharmacovigilance", "retail": "Finance Controller"}.get(a.intake["sector"], "Business owner of the process")
    kpis = [f"Share of {f['uc']} actions approved without rework", "Out-of-scope actions caught per 1,000 runs",
            "Median time to stop the agent in a drill", "Complaints or contests resolved within SLA"]
    if n % 5 == 0:
        kpis.append("An extra KPI beyond the cap")
    return {"controls": controls, "proposals": proposals, "owner_role": owner, "kpis": kpis,
            "red_flags": [f"The {f['uc']} acts on {f['sys']} without a trace id", "Overrides rise week on week"],
            "assumptions": [f"users_affected = {f['who']}: assumed as described."],
            "summary": (f"The {f['uc']} {f['act']} for {f['who']} and is assessed at Tier {a.tier}. "
                        f"The controls focus on a named owner, a go-live gate, the regulator clock and the technical guardrails "
                        f"around {f['sys']}. The owner should confirm the assumptions, run the control tests before go-live and "
                        f"review the levers that would change the tier.")}


def judge(a) -> dict:
    return {"specificity": 4, "faithfulness": 5, "actionability": 4,
            "comment": "Synthetic fixture judgement (recorded for tests, not a real model's view)."}


def golden_entry(a) -> dict:
    """What the golden test pins for one fixture after contextualisation."""
    return {"tier": a.tier, "steps": [s["id"] for s in a.steps], "cf": [c["code"] for c in a.cf],
            "granular": sum(len(c.get("controls", [])) for c in a.cf),
            "contextual": sorted([s["id"] for s in a.steps if s.get("contextual")] + [c["code"] for c in a.cf if c.get("contextual")]),
            "suggested": [x["id"] for x in a.suggested], "flagged": [x["id"] for x in a.flagged],
            "validator_actions": a.llm_audit.get("validator_actions", []), "kpis": len(a.contextual.get("kpis", [])),
            "owner_role": a.contextual.get("owner_role", "")}


SHORT = {"red_flags": "Agent actions without a trace id", "kpis": "Share of actions approved without rework"}


def shortenings(resp: dict) -> dict:
    """Synthetic re-prompt answers (original text -> shortened text) for the over-budget list fields. The deliberate
    over-length contextual_text fault is left unanswered so the sentence-boundary cut is exercised too."""
    from agentic_governance.llm.contextualise import over_budget
    out = {}
    for key, (text, _b) in over_budget(resp).items():
        k = key.split(".")[0]
        if k in SHORT:
            out[text] = SHORT[k]
    return out


def guide_reply(a, n: int) -> dict:
    """Synthetic guide pick: the rules' top candidate when close, else 'none'. One deliberate fault (a non-candidate)."""
    g = a.closest_guide or {}
    if n == 5:
        return {"choice": "research-assistant", "reason": "Deliberate fault: not a candidate, must be ignored."}
    c = (g.get("candidates") or [None])[0]
    if c and g.get("close"):
        return {"choice": c["id"], "reason": f"Same business function as {c['name']}."}
    return {"choice": "none", "reason": "No candidate covers this business function closely."}


def golden(items=None) -> dict:
    from agentic_governance.evaluation import CASES_DIR
    from agentic_governance.llm.contextualise import contextualise
    from agentic_governance.llm.fixture_provider import FixtureProvider
    fp = FixtureProvider(HERE, CASES_DIR)
    return {f["slug"]: golden_entry(contextualise(assess_fixture(f), fp)) for f in (items or fixtures())}


def main() -> int:
    from agentic_governance.evaluation import v2_fixtures
    short = {}
    for n, f in enumerate(fixtures() + v2_fixtures()):
        a = assess_fixture(f)
        s = slug(a.intake["name"])
        resp = response(n, a)
        short.update(shortenings(resp))
        (HERE / f"{s}.contextual.json").write_text(json.dumps(resp, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        (HERE / f"{s}.judge.json").write_text(json.dumps(judge(a), indent=1) + "\n", encoding="utf-8")
        if f["kind"] == "v2":
            (HERE / f"{s}.guide.json").write_text(json.dumps(guide_reply(a, n - len(fixtures())), indent=1) + "\n",
                                                  encoding="utf-8")
    (HERE / "shorten.json").write_text(json.dumps(short, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    (HERE / "golden.json").write_text(json.dumps(golden(), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (HERE / "golden_v2.json").write_text(json.dumps(golden(v2_fixtures()), ensure_ascii=False, indent=1) + "\n",
                                         encoding="utf-8")
    print("wrote", len(fixtures()) + len(v2_fixtures()), "fixtures, shorten.json, golden.json and golden_v2.json to", HERE)
    return 0


if __name__ == "__main__":
    sys.exit(main())
