"""'How this is scored': a plain description of the method in rules.py and context.py, built from the
same constants so the note cannot drift from the engine. Used in page 2 of the report, SCORING.md,
the README and the playground."""
from __future__ import annotations

from . import data as D
from .dimensions import DERIVATION, overrides

TITLE = "How this is scored"

INTRO = ("The tier uses the 10 contextual risk dimensions (D1-D10) of the NASSCOM tiering and the site's tier calculator. "
         "The engine is deterministic: the same intake always gives the same result, and an LLM (if used) never changes the "
         "tier or the controls.")


def factor_rows() -> list[tuple[str, str, int]]:
    """(dimension, how its 0-3 score is derived from the intake, max)."""
    ov = overrides()
    return [(f"{d['code']} {d['name']}" + (" (override)" if d["code"] in ov else ""), DERIVATION[d["code"]], 3) for d in D.dimensions()]


def max_score() -> int:
    return D.tier_formula()["max"]


def cutoffs() -> str:
    th = sorted(D.tier_formula()["thresholds"], key=lambda t: t["min"])
    parts = []
    for n, t in enumerate(th):
        hi = th[n + 1]["min"] - 1 if n + 1 < len(th) else max_score()
        parts.append(f"{t['min']}-{hi} Tier {t['tier']}")
    return ", ".join(parts)


def override_line() -> str:
    ov = ", ".join(sorted(overrides(), key=lambda x: int(x[1:])))
    return (f"Any override dimension ({ov}) at exactly 3 sets at least Tier 3. D2, D3 and D10 all at 3 (severe, irreversible "
            f"and lasting harm) sets Tier 4.")


FLOORS = [
    "Explicit D-scores in the intake (confirmed by the user, with an evidence quote for scores of 2 or 3) replace the derived ones.",
    "Decisions about people, or any DPI connection: at least Tier 3.",
    "Irreversible actions without per-action approval: at least Tier 3.",
    "Operating a critical function (an essential service) without per-action approval, moving money or committing spend with broad "
    "discretion, or acting for citizens at scale through DPI: Tier 4.",
    "Open / ambient agents: at least Tier 3, and Tier 4 with broad discretion or when they move money, commit spend or change production.",
    "Coding agents that change production with broad discretion: at least Tier 3.",
    "Providers of platform or open / ambient agents used beyond a small internal team: at least Tier 2.",
]

METHOD = [
    ("Binding rule and levers", "The rule that sets the tier is named on page 1. Levers change one dimension by one level and re-run "
                                "the same rules (lowering a dimension also lifts the minimum tier that rests on it); only changes that move the tier are shown."),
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
                                "Families a use-case trait triggers are marked elevated and listed first; the rest are baseline. Under each family, the "
                                "granular controls (66 in all) for this agent type that every agent needs or whose minimum tier is reached are listed."),
    ("TRUSTABLE highlights", "Each selected GC step adds 1 to the TRUSTABLE elements of its family. Context adds more (e.g. provider "
                             "role raises Transparent, autonomy raises Enforceable & Intervenable). The five highest are shown in TRUSTABLE order."),
]


def as_markdown() -> str:
    L = [f"## {TITLE}", "", INTRO, "", "| Dimension | Derived score (0-3) from the intake | Max |", "|---|---|---|"]
    L += [f"| {f} | {lv} | {mx} |" for f, lv, mx in factor_rows()]
    L += ["", f"**Score** = sum of D1-D10, 0-{max_score()}. **Tier cut-offs:** {cutoffs()}. {override_line()}", "",
          "Anchors: each dimension's score-0 and score-3 descriptions are the site's text; the score-1 and score-2 "
          "descriptions are interpolated (owner to confirm).", "",
          "**Minimum tiers** (applied after the score; the higher tier wins):", ""]
    L += [f"- {x}" for x in FLOORS]
    L += [""] + [f"- **{h}.** {b}" for h, b in METHOD]
    L += ["- **Reference use cases.** With a curated guide selected, its steps, owners and hooks are used; the tier still comes "
          "from the engine and the report warns if they differ. Otherwise the closest guide is named only when its similarity is "
          "0.65 or more and it is in the same business domain (domain 0.35; then the riskiest action, distinctive actions, agent "
          "type and sector; generic read / write actions are ignored). A guide from a different domain is never offered; below "
          "0.65 the report says there is no close reference guide and links to the site's agent-type chapter.",
          "- **EU AI Act Annex III.** With the EU in scope, an intake that places the use in employment (4(a)/(b)), credit scoring "
          "(5(b)) or public benefits (5(a)) is stated as high-risk with the Art. 26 deployer duties; insurance (5(c), life and "
          "health pricing only) stays conditional.",
          "- **Contextual text (optional LLM).** With an LLM, each selected control gets text written for this use case within the "
          "fixed controls. A validator drops unknown or unselected ids, puts accepted additions under 'suggested by analysis' "
          "(never must-haves), refuses drops of mandatory controls, keeps other drop proposals listed as 'flagged for reviewer', "
          "enforces length budgets and falls back to the canonical statement on any failure.", ""]
    return "\n".join(L)


def compact_note(a) -> list[str]:
    """The page-2 scoring note for one report (markdown-bold strings); the full method is in SCORING.md."""
    dims = " · ".join(f"{d['code']} {d['score']}" + ("*" if d["source"] != "derived" else "") for d in a.dimensions)
    explicit = any(d["source"] != "derived" for d in a.dimensions)
    floors = ("Decisions about people or DPI: T3. Irreversible without per-action approval: T3. Operating a critical function "
              "without per-action approval, moving money or committing spend with broad discretion, or citizens at scale through "
              "DPI without per-action approval: T4. "
              "Open / ambient agents: T3 (T4 with discretion, money or production). Coding agents changing production with "
              "discretion: T3. Providers of platform or open agents beyond a small team: T2.")
    out = [f"**Formula.** Sum of D1-D10 (0-{max_score()}). Cut-offs: {cutoffs()}. {override_line()} Then the minimum tiers; the highest wins.",
           f"**This report.** Sum {a.score}/{max_score()}, Tier {a.tier}. Binding: " + "; ".join(b["rule"] for b in a.binding) + ".",
           f"**Scores.** {dims}" + (" (* given in the intake)" if explicit else " (derived from the intake)") +
           ". Score 0 and 3 anchors are the site's; 1 and 2 are interpolated (owner to confirm).",
           f"**Minimum tiers.** {floors}",
           "**Controls.** GC: by tier minimum or condition; must-haves start with GC-2.1, GC-2.3, GC-5.2 (+GC-6.3 at T4), then "
           "agent-type, role and trait controls. CF: families linked to the GC steps and traits (elevated first); under each, the "
           "granular controls for this agent type that every agent needs or whose minimum tier is reached. Full method: SCORING.md."]
    if a.guide_used:
        out.append(f"**Reference guide.** Steps, owners and hooks from '{a.guide_used}'; the tier is the engine's.")
    else:
        from .report import guide_line
        gl = guide_line(a)
        if gl:
            out.append(f"**Reference guide.** {gl}")
    if a.llm_audit:
        n = len(a.llm_audit.get("validator_actions", []))
        out.append(f"**LLM.** Contextual text only ({a.llm_audit.get('provider')}, {a.llm_audit.get('model') or 'default model'}, "
                   f"prompt {a.llm_audit.get('prompt_version')}); the validator made {n} intervention(s); audit record in the JSON.")
    return out
