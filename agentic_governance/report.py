"""Render an Assessment as a visual two-page report: Markdown, printable HTML (inline SVG) and PDF (see pdf.py)."""
from __future__ import annotations

import html

from . import policy
from . import visual as V
from .intake import AGENT_TYPES, ROLES
from .rules import Assessment

SECTIONS = [
    "D1-D10 profile",
    "Tier and why",
    "TRUSTABLE highlights",
    "Top failures and risks",
    "Governance controls (GC)",
    "Technical controls (CF)",
    "Role obligations",
    "Who approves, owns and reports",
    "Regulatory hooks",
    "Red flags and stop condition",
    "How this is scored",
    "Tier levers",
    "Interaction setting",
    "RACI excerpt",
    "Suggested by analysis",
]
MAX_HOOKS = 4   # per region on the visual report (all are in the Markdown / JSON)
MAX_OBLIG = 6


def _version() -> str:
    from . import __version__
    return __version__


def clip(s: str, n: int) -> str:
    """Shorten at a sentence, clause or word boundary; never mid-word and never with an ellipsis (R2-5)."""
    from .text import fit_text
    return fit_text(s, n)


def short_title(s: str, n: int) -> str:
    """A label short enough for the compact report: the title up to its first comma, colon or bracket when the whole
    title is longer than n; whole words only, no ellipsis and no added full stop."""
    t = " ".join(str(s).split())
    if len(t) <= n:
        return t
    import re
    head = re.split(r"\s*[,:;(\u2013\u2014]\s*|\s+-\s+", t)[0]
    if len(head) <= n:
        return head
    words, out = head.split(" "), ""
    for w in words:
        if len((out + " " + w).strip()) > n:
            break
        out = (out + " " + w).strip()
    return out or words[0]


def also_shown(a: Assessment) -> list[dict]:
    """The ranked, capped 'also applies' list for the reports (the full list is in the JSON export)."""
    from .rules import ALSO_CAP
    return a.also_applies_shown or a.also_applies[:ALSO_CAP]


def also_more(a: Assessment) -> str:
    if not a.also_applies:
        return ""
    return f"+{len(a.also_applies)} more apply (top {len(also_shown(a))} in Markdown, all in JSON)"


def cf_sub(c: dict) -> str:
    if "elevated" not in c:
        return ""
    return f"Elevated for this use case: {c['why']}" if c["elevated"] else "Baseline at this tier"


def cf_count(a: Assessment) -> str:
    n_el = sum(1 for c in a.cf if c.get("elevated"))
    return f"{len(a.cf)} of 14 apply" + (f", {n_el} elevated" if any("elevated" in c for c in a.cf) else "")


def guide_line(a: Assessment, md: bool = False) -> str:
    """The closest-guide sentence. When no curated guide is close (or none exists for the domain), say so and point to
    the site's agent-type chapter (R2-1, 8.3)."""
    from . import data as D
    g = a.closest_guide
    if not g:
        return ""
    if g.get("close", True) and g.get("id"):
        u = D.site_link("guides")
        name = f"[{g['name']}]({u})" if (md and u) else g["name"]
        return f"Closest reference guide: {name} (`{g['id']}`, similarity {g.get('similarity', 1.0):.2f}, same domain)."
    dom = g.get("domain_label") or "this domain"
    u = D.site_link(g.get("chapter") or "agent-types")
    t = AGENT_TYPES.get(g.get("agent_type") or a.intake.get("agent_type"), "").split(" (")[0].lower() or "this type of"
    where = (f"[the site's agent-type chapter]({u})" if md else f"the site's agent-type chapter ({u})") if u else "the site's agent-type chapter"
    return (f"No close reference guide: none of the curated use-case guides covers {dom.lower()} closely enough, so the "
            f"controls come from the rules engine alone. For {t} agents, see {where}.")


def facts_view(a: Assessment) -> list[str]:
    """Key facts that drive the tier and are easy to miss: money limits, critical function, why this agent type."""
    from . import dimensions as DM
    from .intake import Intake
    i = Intake.from_dict(a.intake)
    out = [x[0].upper() + x[1:] for x in DM.money_summary(i)]
    if i.operates_critical_function:
        out.append("Operates a critical function (essential service)")
    if i.agent_type_reason:
        out.append(f"Agent type: {AGENT_TYPES.get(i.agent_type, i.agent_type).split(' (')[0]}, because "
                   f"{i.agent_type_reason[0].lower() + i.agent_type_reason[1:]}".rstrip("."))
    return out



def _mdb(badge: str, kind: str | None = None) -> str:
    """Markdown badge linked to its site section (8.3)."""
    from . import data as D
    return D.md_badge(badge, kind)


def link(badge: str) -> str:
    from . import data as D
    return D.badge_link(badge)


def step_text(s: dict) -> str:
    return s.get("contextual") or s.get("step", "")


def has_context(a: Assessment) -> bool:
    return bool(a.contextual)


def ctx_label(a: Assessment) -> str:
    if not a.contextual:
        return ""
    from .llm.contextualise import LABEL, VARIES
    return LABEL + ("" if a.contextual.get("cached") else f". {VARIES}")


def levers_view(a: Assessment, n: int = 3) -> list[str]:
    down = [l for l in a.levers if l["direction"] == "down"]
    up = [l for l in a.levers if l["direction"] == "up"]
    out = [f"↓ {l['change']} → Tier {l['new_tier']}" for l in down[:n]]
    if not down:
        out.append(f"No single one-level change lowers Tier {a.tier}." if a.tier > 1 else "Already Tier 1.")
    out += [f"↑ {l['change']} → Tier {l['new_tier']}" for l in up[: max(1, n - len(out) + 1)]]
    return out


def owner_view(a: Assessment) -> str:
    o = a.contextual.get("owner_role") if a.contextual else ""
    return f"{o} (suggested for this use case; {a.owner[0].lower()}{a.owner[1:]})" if o else a.owner


def reporting_view(a: Assessment) -> str:
    k = a.contextual.get("kpis") if a.contextual else []
    return a.reporting + (" KPIs: " + "; ".join(k) + "." if k else "")


def red_flags_view(a: Assessment) -> list[str]:
    out = []
    for r in (a.contextual.get("red_flags") if a.contextual else []) + a.red_flags:
        if r not in out:
            out.append(r)
    return out


def assumptions_view(a: Assessment) -> list[str]:
    return list(a.intake.get("assumptions") or []) + [f"{x} (LLM)" for x in (a.contextual.get("assumptions") if a.contextual else [])]


def summary_view(a: Assessment, narrative: str | None) -> str:
    return narrative or (a.contextual.get("summary") if a.contextual else "") or ""


def incident_line(c: dict) -> str:
    x = c.get("incident")
    return f"Incident: {x['title']} ({x['date']}; {x['grade']})" if x else ""


def granular_line(c: dict, compact: bool = False, clip_at: int | None = 34, md: bool = False) -> str:
    """Granular controls of one CF family. Full: every id with its title. Compact (visual reports): elevated ones with a
    short title, the rest as ids."""
    g = c.get("controls", [])
    if not compact:
        return "; ".join(("▲ " if x["elevated"] else "") + f"{_mdb(x['id']) if md else x['id']} {x['title']}" for x in g)
    el = [f"▲{x['id']} {short_title(x['title'], clip_at) if clip_at else x['title']}" for x in g if x["elevated"]]
    rest = [x["id"] for x in g if not x["elevated"]]
    return "; ".join(el + ([", ".join(rest)] if rest else []))


def to_json(a: Assessment, narrative: str | None = None) -> str:
    """Full machine-readable export: every selected control (including the full 'also applies' list, the canonical
    statements and the granular CF controls), the intake with the user's verbatim source text, the D1-D10 profile,
    the LLM audit record (when an LLM was used) and the policy notice."""
    import json
    from . import data as D
    d = a.to_dict()
    for s in d.get("steps", []):
        c = D.control(s["id"]) or {}
        s["statement"] = c.get("statement", "")
    summ = summary_view(a, narrative)
    out = {"generator": f"agentic_governance {_version()}", "policy_notice": policy.SHORT, "data_sha256": a.data_sha256,
           "narrative": summ or None, "narrative_note": "LLM-written; does not set the tier or controls." if summ else None,
           "contextual_note": ctx_label(a) or None, "audit_record": a.llm_audit or None, "assessment": d}
    return json.dumps(out, ensure_ascii=False, indent=1)


def obligations_view(a: Assessment) -> list[dict]:
    """Top obligations per role for the visual report (all are in the JSON)."""
    if a.intake.get("role") == "both":
        prov = [o for o in a.role_obligations if o["who"] == "Provider"][:3]
        dep = [o for o in a.role_obligations if o["who"] == "Deployer"][:3]
        return prov + dep
    return a.role_obligations[:MAX_OBLIG]


def to_markdown(a: Assessment, narrative: str | None = None) -> str:
    i = a.intake
    role = i.get("role", "deployer")
    L: list[str] = [f"# Governance report: {i['name']}"]
    if i.get("description"):
        L.append(f"_{i['description'].strip()}_")
    asm = assumptions_view(a)
    if asm:
        L += ["", "**Assumptions to confirm** (inferred, not stated in the description you gave):", ""] + [f"- {x}" for x in asm]
    fx = facts_view(a)
    if fx:
        L += ["", "**Key facts:** " + " · ".join(fx) + "."]
    L += ["", f"**Tier {a.tier}: {a.tier_name}** · {AGENT_TYPES.get(i['agent_type'], i['agent_type'])} · {ROLES[role].split(':')[0]}", ""]
    if a.tier_line:
        L += [f"> {a.tier_line}", ""]
    summ = summary_view(a, narrative)
    if summ:
        L += ["## Summary", "", summ.strip(), "", "> Summary written by an LLM around the deterministic result below. It does not set the tier or the controls.", ""]
    for w in a.warnings:
        L.append(f"> Note: {w}")
    L += [f"## {SECTIONS[0]}", "", V.chips_md(i), ""] + V.meters_md(a) + [""]
    L.append(f"Sum {a.score}/30 · composition: " + " · ".join(f"{s['label']} {s['pct']}%" for s in V.score_segments(a)))
    L += ["", f"## {SECTIONS[1]}", "", " ".join(a.tier_reasons), ""]
    L += ["**Binding:** " + "; ".join(b["rule"] for b in a.binding) + ".", "", f"_{a.agent_focus}_", ""]
    if a.capability_tiers:
        L += ["**Per-capability tiers:** " + "; ".join(f"{c['name']} Tier {c['tier']} (sum {c['sum']})" for c in a.capability_tiers), ""]
    L += [f"## {SECTIONS[11]}", ""] + [f"- {x}" for x in levers_view(a, 5)] + [""]
    L += [f"## {SECTIONS[12]}", ""]
    for x in a.interaction:
        L.append(f"- **{x['label']}** ({x['focus']}): {x['risk']}" + (f" Safeguards: {', '.join(x['safeguards'])}." if x["safeguards"] else ""))
    L += ["", f"## {SECTIONS[2]}", ""] + [f"- **{_mdb(t['letter'], 'TRUSTABLE')} {t['name']}** ({t['kind'].lower()}): {t['line']}" for t in a.trustable] + [""]
    L += [f"## {SECTIONS[3]}", ""]
    for c in a.categories:
        x = c.get("incident")
        L.append(f"- **{_mdb('F' + str(c['id']))} {c['name']}**" + (f": {c['question']}" if c.get("question") else "")
                 + (f" _e.g. {'; '.join(c['examples'])}_" if c.get("examples") else "")
                 + (f"  \n  Incident: [{x['title']}]({x['url']}) ({x['date']}; evidence: {x['grade']}"
                    + ("; type or sector tag uncertain" if x.get("uncertain_tags") else "") + ")" if x else
                    "  \n  _No recorded incident matches this agent type and sector._"))
    L += ["", f"## {SECTIONS[7]}", "", f"- **Approves (accepts residual risk):** {a.approver}", f"- **Owns:** {owner_view(a)}",
          f"- **Reporting:** {reporting_view(a)}", f"- **Audit:** {a.audit}"]
    if a.role_duties:
        L.append("- **Who does what:** " + "; ".join(f"{r}: {', '.join(ids)}" for r, ids in a.role_duties.items()))
    L += ["", f"## {SECTIONS[4]}", ""]
    if has_context(a):
        L += [f"_{ctx_label(a)}. Canonical statements are in the appendix._", ""]
    for n, s in enumerate(a.steps, 1):
        L.append(f"{n}. **{_mdb(s['id'])} {s['title']}**: {step_text(s)}" + (f" _Why here: {s['why_here']}_" if s.get("why_here") else "")
                 + (f" _Evidence: {s['evidence']}_" if s.get("evidence") else ""))
    if a.suggested:
        L += ["", f"**{SECTIONS[14]}** (proposed by the LLM, accepted by the validator; not must-haves): "
              + "; ".join(f"{_mdb(x['id'])} {x['title']}" + (f" ({x['reason']})" if x.get("reason") else "") for x in a.suggested) + "."]
    if a.flagged:
        L += ["", "**Flagged for reviewer** (the LLM proposed dropping these; they stay listed): "
              + "; ".join(f"{x['id']}: {x['reason']}" for x in a.flagged) + "."]
    if a.also_applies:
        shown = also_shown(a)
        rest = len(a.also_applies) - len(shown)
        L += ["", "Also applies (ranked by the top risks): " + ", ".join(f"{_mdb(x['id'])} {x['title']}" for x in shown) + "."
              + (f" {rest} more in the JSON export." if rest > 0 else "")]
    L += ["", f"## {SECTIONS[5]} ({cf_count(a)})", ""]
    for n, c in enumerate(a.cf, 1):
        L.append(f"{n}. **{_mdb(c['code'])} {c['name']}**" + (f" ({cf_sub(c)})" if cf_sub(c) else "") + f": {c.get('contextual') or c.get('purpose', '')}"
                 + (f" _At Tier {a.tier}: {c['at_tier']}._" if c.get("at_tier") else "")
                 + (f" Owner: {c['owner']}." if c.get("owner") else ""))
        if c.get("controls"):
            L.append(f"   - Granular controls ({len(c['controls'])}): " + granular_line(c, md=True))
    L += ["", f"_▲ = granular control elevated for this use case (its family is elevated and it addresses a top risk). "
              f"{sum(len(c.get('controls', [])) for c in a.cf)} of 66 granular controls apply._", ""]
    L += [f"## {SECTIONS[6]}", "", a.role_framing, ""]
    L += [f"- **{o['who']}:** {o['text']} ({', '.join(_mdb(x) for x in o['gc'])})" for o in a.role_obligations] + [""]
    if a.raci.get("rows"):
        L += [f"## {SECTIONS[13]}", "", "| Activity | " + " | ".join(a.raci["actors"]) + " |", "|---|" + "---|" * len(a.raci["actors"])]
        L += [f"| {r['activity']} | " + " | ".join(r["cells"]) + " |" for r in a.raci["rows"]]
        L += ["", "_R responsible · A accountable · C consulted · I informed. Actors relevant to this agent type; the full 9-actor RACI is on the site._", ""]
    L += [f"## {SECTIONS[8]}", "", "**India**", ""] + ([_hook_md(h) for h in a.hooks_india] or
                                                    ["- India is not among the jurisdictions in scope; India hooks are not shown."])
    L += ["", "**Global**", ""] + [_hook_md(h) for h in a.hooks_global] + [""]
    L += [f"## {SECTIONS[9]}", "", "**Red flags**", ""] + [f"- {r}" for r in red_flags_view(a)]
    L += ["", f"**Stop condition:** {a.stop}", ""]
    if guide_line(a):
        L.append(f"_{guide_line(a, md=True)}_")
    from . import scoring as SC
    L += ["", SC.as_markdown().replace("**Score** = sum", f"**This report:** sum {a.score}/{SC.max_score()}, Tier {a.tier}." + (f" Steps, owners and hooks from the reference use case '{a.guide_used}'; the tier is the engine's." if a.guide_used else "") + "\n\n**Score** = sum")]
    if has_context(a):
        from . import data as D
        L += ["", "## Appendix: canonical control statements", ""]
        L += [f"- **{_mdb(s['id'])} {s['title']}**: {(D.control(s['id']) or {}).get('statement', s.get('step', ''))}" for s in a.steps]
    L += ["", "---", f"**{policy.TITLE}.** {policy.SHORT}", "",
          f"_Generated by agentic_governance {_version()} (deterministic rules engine; data sha256 {a.data_sha256[:12]})._", ""]
    return "\n".join(L)


def _hook_md(h: dict) -> str:
    return f"- {h['text']}" + (f" ([source]({h['url']}))" if h.get("url") else "")


# ------------------------------------------------------------------ HTML (two A4 pages)
TINTS = {"risk": ("#FBE6E1", V.RED), "gc": ("#ECE8FF", V.VIOLET), "cf": ("#F6E4FA", V.MAGENTA), "neutral": ("#F3F2F7", V.INK)}
LETTER_COLOR = {"Tp": V.VIOLET, "R": V.RED, "U": V.MAGENTA, "S": V.INK, "Tr": V.VIOLET, "A": V.RED, "B": V.MAGENTA, "L": V.INK, "E": V.RED}

_CSS = f"""*{{box-sizing:border-box}}html{{background:#d9d7e2}}body{{margin:0;font-family:{V.FONT};color:{V.INK};font-size:7.8pt;line-height:1.3}}
.page{{width:210mm;height:297mm;margin:10mm auto;background:#fff;padding:8mm 9mm 0;position:relative;overflow:hidden;box-shadow:0 2px 12px rgba(18,18,20,.18)}}
.in{{transform-origin:top left}}
.kick{{font-size:7pt;font-weight:700;letter-spacing:.08em;color:#4A4560;text-transform:uppercase}}
h1{{font-size:16pt;line-height:1.15;margin:1mm 0 1mm;letter-spacing:-.01em}}.desc{{color:#3b3650;font-size:8pt}}
.top{{display:flex;justify-content:space-between;gap:6mm}}.badges{{text-align:right;white-space:nowrap}}
.badge{{display:inline-block;padding:1mm 2.4mm;font-weight:700;font-size:7.6pt;margin:0 0 1mm 1mm}}
.pchips{{margin:1.5mm 0 0}}.pc{{display:inline-block;font-size:6.6pt;padding:.3mm 2mm;margin:.8mm 1mm 0 0;font-weight:600}}.pc i{{font-style:normal;font-weight:400;opacity:.75}}
.why{{margin:2mm 0 2.6mm;font-size:7.8pt}}
.panel{{border:1.2px solid var(--c);margin:0 0 3.2mm;break-inside:avoid;display:flex;flex-direction:column}}.panel>.band{{background:var(--c);color:#fff;font-weight:700;font-size:7.6pt;letter-spacing:.06em;
text-transform:uppercase;padding:1.1mm 2.4mm;display:flex;justify-content:space-between;align-items:center}}.panel>.band span{{font-weight:400;letter-spacing:0;text-transform:none;font-size:6.8pt}}
.panel>.body{{flex:1;background:var(--t);padding:2mm 2.4mm .6mm}}.two{{display:grid;grid-template-columns:1fr 1fr;gap:0 5mm}}
.it{{display:flex;gap:2.2mm;margin:0 0 1.5mm}}.it>b.id{{flex:0 0 auto;min-width:11.5mm;height:3.8mm;line-height:3.8mm;text-align:center;font-size:6.4pt;color:#fff;padding:0 1mm}}
.it .t{{font-size:7.6pt}}.it .t b{{font-weight:700}}.it .s{{display:block;font-size:6.5pt;color:#5A5470;margin-top:.4mm}}
.it.sm>b.id{{min-width:4.6mm}}
.cols{{display:grid;grid-template-columns:.94fr 1.06fr;gap:0 4mm}}
.cells{{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm;margin:0 0 3.2mm}}.cells div{{background:{V.PANEL};border-left:1mm solid {V.INK};padding:1.2mm 2mm;font-size:7pt}}
.cells b{{display:block;font-size:6.2pt;letter-spacing:.06em;color:#4A4560;text-transform:uppercase}}
.flags{{margin:0 0 2mm;font-size:6.8pt}}.flags b{{color:{V.RED};font-size:7.4pt;letter-spacing:.06em;margin-right:1.5mm}}.flags span{{display:inline-block;background:{V.RED};color:#fff;padding:.3mm 2mm;margin:.6mm 1mm 0 0;font-weight:600}}
.stop{{background:{V.INK};color:#fff;padding:1.8mm 2.6mm;font-weight:700;font-size:7.6pt;margin-bottom:3mm}}
.sq{{display:inline-flex;gap:.6mm;margin-left:2mm;vertical-align:middle}}.sq i{{width:2.4mm;height:2.8mm;display:inline-block;background:#8E2FA3}}.sq i.on{{background:#fff}}
table.sc{{border-collapse:collapse;width:100%;font-size:6.6pt;margin:1mm 0 1.5mm;background:#fff}}table.sc td{{padding:.7mm 1.5mm;border-bottom:1px solid #E8E6F0;vertical-align:top}}
table.sc td:first-child{{font-weight:700;width:38mm}}table.sc td:last-child{{color:{V.VIOLET};font-weight:700;width:12mm;text-align:right}}
.scn{{font-size:6.7pt}}.scn p{{margin:0 0 1.2mm}}
.foot{{position:absolute;left:9mm;right:9mm;bottom:5mm;border-top:2px solid {V.VIOLET};padding-top:1.2mm;font-size:6.2pt;color:#3b3650;display:flex;justify-content:space-between;gap:6mm}}
.foot .pg{{font-weight:700;color:{V.INK};white-space:nowrap;font-size:8pt}}a{{color:{V.VIOLET}}}
.tierline{{background:{V.INK};color:#fff;padding:1.6mm 2.6mm;font-weight:700;font-size:8pt;margin:1.6mm 0 1.4mm}}.tierline span{{font-weight:400;opacity:.85}}
.lv{{font-size:7pt}}.lv div{{margin:0 0 .9mm}}.lv b.d{{color:{V.VIOLET}}}.lv b.u{{color:{V.RED}}}
.ix{{font-size:7pt}}.ix .chip{{display:inline-block;background:{V.INK};color:#fff;font-weight:700;padding:.3mm 2mm;margin:0 1mm .8mm 0}}.ix p{{margin:0 0 1mm}}
.gr{{display:block;font-size:6.3pt;color:#3b3650;margin-top:.5mm}}.gr i{{font-style:normal;font-weight:700;color:{V.MAGENTA}}}
details.cs{{font-size:6.3pt;color:#5A5470;margin-top:.3mm}}details.cs summary{{cursor:pointer;color:{V.VIOLET}}}
.llm{{font-size:6.4pt;color:#5A5470;font-style:italic}}
table.raci{{border-collapse:collapse;width:100%;font-size:6.3pt;background:#fff}}table.raci td,table.raci th{{border:1px solid #E8E6F0;padding:.5mm 1mm;text-align:center}}
table.raci th{{font-weight:700;font-size:5.8pt;color:#4A4560}}table.raci td:first-child{{text-align:left;font-weight:600}}table.raci td.A{{background:{V.RED};color:#fff;font-weight:700}}table.raci td.R{{background:{V.VIOLET};color:#fff;font-weight:700}}
a.bd{{text-decoration:none}}
.note{{background:#FFF3EF;border-left:3px solid {V.RED};padding:1.5mm 3mm;font-size:8.4pt;margin:1mm 0}}
.pbtn{{position:fixed;top:12px;right:12px;font:inherit;font-size:12px;padding:6px 12px;border:1px solid {V.GREY};background:#fff;cursor:pointer;z-index:9}}
@media print{{html{{background:#fff}}.page{{margin:0;box-shadow:none;break-after:page}}.page:last-child{{break-after:auto}}.pbtn{{display:none}}@page{{size:A4;margin:0}}
*{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}}}"""

# Each page is a fixed A4 box; if its content is taller, scale that page's content down to fit (same on screen and in print).
_FIT_JS = ("<script>(function(){function fit(){document.querySelectorAll('.page').forEach(function(p){var i=p.querySelector('.in');"
           "i.style.transform='';i.style.width='';var f=p.querySelector('.foot');var avail=p.clientHeight-(f?f.offsetHeight+22:0)-30;"
           "var h=i.scrollHeight;if(h>avail){var s=avail/h;i.style.transform='scale('+s+')';i.style.width=(100/s)+'%';}});}"
           "window.addEventListener('load',fit);window.addEventListener('beforeprint',fit);fit();})();</script>")


def _panel_html(kind: str, title: str, items: str, right: str = "", two: bool = False) -> str:
    t, c = TINTS[kind]
    return (f"<section class='panel' style='--c:{c};--t:{t}'><div class='band'>{html.escape(title)}"
            f"<span>{right}</span></div><div class='body{' two' if two else ''}'>{items}</div></section>")


def _badge_html(badge: str, color: str) -> str:
    e = html.escape
    url = link(badge)
    b = f"<b class='id' style='background:{color}'>{e(badge)}</b>"
    return f"<a class='bd' href='{e(url)}' target='_blank' rel='noopener' title='Open on the site'>{b}</a>" if url else b


def _item_html(badge: str, color: str, name: str, desc: str, sub: str = "", small: bool = False, extra: str = "") -> str:
    e = html.escape
    return (f"<div class='it{' sm' if small else ''}'>{_badge_html(badge, color)}<div class='t'>"
            + (f"<b>{e(name)}.</b> " if name else "") + e(desc) + (f"<span class='s'>{e(sub)}</span>" if sub else "") + extra + "</div></div>")


def _foot_html(a: Assessment, page: int) -> str:
    e = html.escape
    left = (f"<span><b>{e(policy.TITLE)}.</b> {e(policy.SHORT)}</span>" if page == 2
            else f"<span>{e(policy.TITLE)}: guidance only, not compliance evidence. Full notice on page 2.</span>")
    return (f"<div class='foot'>{left}<span style='text-align:right'><span class='pg'>Page {page} of 2</span><br>"
            f"agentic_governance {_version()} · data {a.data_sha256[:8]}</span></div>")


def scoring_html(a: Assessment | None = None) -> str:
    from . import scoring as SC
    e = html.escape
    rows = "".join(f"<tr><td>{e(f)}</td><td>{e(lv)}</td><td>max {mx}</td></tr>" for f, lv, mx in SC.factor_rows())
    this = f" This report: sum {a.score}/{SC.max_score()}, Tier {a.tier}." if a else ""
    if a is not None and a.guide_used:
        this += f" Steps, owners and hooks from the reference use case '{a.guide_used}'; the tier is the engine's."
    elif a is not None and guide_line(a):
        this += " " + guide_line(a)
    out = [f"<div class='scn'><p><i>{e(SC.INTRO)}</i></p><table class='sc'>{rows}</table>",
           f"<p><b>Score</b> = sum of D1-D10, 0-{SC.max_score()}. <b>Cut-offs:</b> {e(SC.cutoffs())}. {e(SC.override_line())}{this}</p>",
           "<p><b>Minimum tiers</b> (after the score; the higher tier wins): " + e(" ".join(SC.FLOORS)) + "</p>"]
    out += [f"<p><b>{e(h)}.</b> {e(b)}</p>" for h, b in SC.METHOD]
    out.append("</div>")
    return "".join(out)


def to_html(a: Assessment, narrative: str | None = None, print_button: bool = True) -> str:
    e = html.escape
    i = a.intake
    role = i.get("role", "deployer")
    tc = V.TIER_COLOR[a.tier]
    p: list[str] = [f"<!doctype html><html><head><meta charset='utf-8'><title>Governance report: {e(i['name'])}</title><style>{_CSS}</style></head><body>"]
    if print_button:
        p.append("<button class='pbtn' onclick='window.print()'>Print / save as PDF</button>")
    # ---------------- page 1
    p.append("<div class='page'><div class='in'>")
    p.append(f"<div class='top'><div><div class='kick'>Governance report · NASSCOM TRUSTABLE</div><h1>{e(i['name'])}</h1>")
    if i.get("description"):
        p.append(f"<div class='desc'>{e(i['description'])}</div>")
    asm = assumptions_view(a)
    if asm:
        p.append("<div class='desc' style='margin-top:1mm'><b>Assumptions to confirm:</b> " + e(" · ".join(asm)) + "</div>")
    fx = facts_view(a)
    if fx:
        p.append("<div class='desc' style='margin-top:.6mm'><b>Key facts:</b> " + e(" · ".join(fx)) + ".</div>")
    p.append(f"</div><div class='badges'><span class='badge' style='background:{tc};color:{V.text_on(tc)}'>Tier {a.tier} · {e(a.tier_name)}</span><br>"
             f"<span class='badge' style='background:{V.INK};color:#fff'>{e(V.AGENT_TYPES_SHORT[i['agent_type']])} agent</span><br>"
             f"<span class='badge' style='background:{V.VIOLET};color:#fff'>{e(V.ROLE_SHORT[role])}</span></div></div>")
    if a.tier_line:
        p.append(f"<div class='tierline'>{e(a.tier_line)} <span>{e(a.agent_focus)}</span></div>")
    for w in a.warnings:
        p.append(f"<div class='note'>{e(w)}</div>")
    summ = summary_view(a, narrative)
    if summ:
        p.append(f"<div class='note'><b>Summary (LLM-written, does not set the tier or controls):</b> {e(summ)}</div>")
    p.append("<div style='margin-top:1mm'>" + V.profile_svg(a) + "</div>" + V.chips_html(i))
    lv = "".join(f"<div>{e(x)}</div>" for x in levers_view(a))
    if a.capability_tiers:
        lv += "<div><b>Per capability:</b> " + e("; ".join(f"{c['name']} T{c['tier']}" for c in a.capability_tiers)) + "</div>"
    ix = "".join(f"<p><span class='chip'>{e(x['label'])}</span>{e(x['risk'])}"
                 + (f" <i>Safeguards: {e(', '.join(x['safeguards']))}.</i>" if x["safeguards"] else "") + "</p>" for x in a.interaction)
    p.append("<div class='cols' style='margin-top:2mm'>" + _panel_html("neutral", SECTIONS[11], f"<div class='lv'>{lv}</div>", "one dimension, one level")
             + _panel_html("neutral", SECTIONS[12], f"<div class='ix'>{ix}</div>") + "</div>")
    t_items = "".join(_item_html(t["letter"], LETTER_COLOR.get(t["id"], V.VIOLET), t["name"], t["line"], small=True) for t in a.trustable)
    r_items = ""
    for c in a.categories:
        x = c.get("incident")
        inc = (f"<span class='s'>Incident: <a href='{e(x['url'])}' target='_blank' rel='noopener'>{e(x['title'])}</a> "
               f"({e(x['date'])}; {e(x['grade'])})</span>") if x else ""
        r_items += _item_html(f"F{c['id']}", V.RED, c["name"], c.get("question", ""), extra=inc)
    p.append("<div class='cols'>" + _panel_html("neutral", SECTIONS[2], t_items) + _panel_html("risk", SECTIONS[3], r_items, "one incident each, with evidence grade") + "</div>")
    p.append(f"<div class='cells'><div><b>Approves</b>{e(a.approver)}</div><div><b>Owns</b>{e(owner_view(a))}</div>"
             f"<div><b>Reporting</b>{e(reporting_view(a))}</div><div><b>Audit</b>{e(a.audit)}</div></div>")
    hk = "".join(_item_html("IN", V.VIOLET, "", h["text"], h.get("label", "")) for h in a.hooks_india[:MAX_HOOKS]) + \
        "".join(_item_html("Global", V.INK, "", h["text"], h.get("label", "")) for h in a.hooks_global[:MAX_HOOKS])
    n_more = max(0, len(a.hooks_india) - MAX_HOOKS) + max(0, len(a.hooks_global) - MAX_HOOKS)
    p.append(_panel_html("neutral", SECTIONS[8], hk, "India first, then global" + (f" · +{n_more} in full report" if n_more else ""), two=True))
    p.append("<div class='flags'><b>RED FLAGS</b>" + "".join(f"<span>{e(r)}</span>" for r in red_flags_view(a)[:4]) + "</div>")
    p.append(f"<div class='stop'>Stop condition: {e(a.stop)}</div>")
    p.append("</div>" + _foot_html(a, 1) + "</div>")
    # ---------------- page 2
    from . import data as D
    p.append("<div class='page'><div class='in'>")
    p.append(f"<div class='kick' style='margin-bottom:2.5mm'>{e(i['name'])} · Tier {a.tier} {e(a.tier_name)} · "
             f"{e(V.AGENT_TYPES_SHORT[i['agent_type']])} agent · {e(V.ROLE_SHORT[role])}</div>")
    more = also_more(a)
    g_items = ""
    for s in a.steps:
        canon = (D.control(s["id"]) or {}).get("statement", "")
        extra = (f"<details class='cs'><summary>Canonical statement</summary>{e(canon)}</details>" if s.get("contextual") else "")
        sub = " · ".join(x for x in [("Why here: " + s["why_here"]) if s.get("why_here") else "", ("Evidence: " + s["evidence"]) if s.get("evidence") else ""] if x)
        g_items += _item_html(s["id"], V.VIOLET, s["title"], step_text(s), sub, extra=extra)
    if a.suggested:
        g_items += f"<div class='s' style='margin:1mm 0 .6mm;font-weight:700'>{e(SECTIONS[14])} (not must-haves)</div>"
        g_items += "".join(_item_html(x["id"], "#8A829E", x["title"], x.get("reason", "")) for x in a.suggested)
    if a.flagged:
        g_items += "<div class='llm'>Flagged for reviewer: " + e("; ".join(f"{x['id']}: {x['reason']}" for x in a.flagged)) + "</div>"
    if has_context(a):
        g_items += f"<div class='llm'>{e(ctx_label(a))}</div>"
    p.append(_panel_html("gc", f"{SECTIONS[4]} · {len(a.steps)} must-have steps", g_items, e(more)))
    sel = {c["code"] for c in a.cf}
    sq = "<span class='sq'>" + "".join(f"<i class='{'on' if f'CF-{k + 1}' in sel else ''}' title='CF-{k + 1}'></i>" for k in range(14)) + "</span>"
    c_items = ""
    for c in a.cf:
        sub = " · ".join(x for x in [cf_sub(c), f"At Tier {a.tier}: {c['at_tier']}" if c.get("at_tier") else "",
                                      f"Owner: {c['owner']}" if c.get("owner") else ""] if x)
        gl = granular_line(c, compact=True, clip_at=None)
        extra = f"<span class='gr'><i>{len(c.get('controls', []))} granular:</i> {e(gl)}</span>" if c.get("controls") else ""
        c_items += _item_html(c["code"], V.MAGENTA if c.get("elevated", True) else "#8A829E", c["name"], c.get("contextual") or c.get("purpose", ""), sub, extra=extra)
    p.append(_panel_html("cf", f"{SECTIONS[5]} · {cf_count(a)} · {granular_total(a)} of 66 granular", c_items, sq))
    ob = "".join(_item_html(o["who"][:3].upper(), V.MAGENTA if o["who"] == "Provider" else V.VIOLET, o["who"], o["text"],
                            ", ".join(o["gc"]) + (("  ·  " + ", ".join(o["src"])) if o.get("src") else "")) for o in obligations_view(a))
    ob = f"<div class='s' style='font-size:7pt;color:#3b3650;margin-bottom:1.6mm'>{e(a.role_framing)}</div>" + ob
    rc = ""
    if a.raci.get("rows"):
        rc = ("<table class='raci'><tr><th></th>" + "".join(f"<th title='{e(full)}'>{e(x)}</th>" for x, full in zip(a.raci.get("short") or a.raci["actors"], a.raci["actors"])) + "</tr>"
              + "".join("<tr><td>" + e(r["activity"]) + "</td>" + "".join(f"<td class='{e(v)}'>{e(v)}</td>" for v in r["cells"]) + "</tr>" for r in a.raci["rows"])
              + "</table><div class='llm' style='margin-top:.6mm'>R responsible · A accountable · C consulted · I informed</div>")
    p.append("<div class='cols'>" + _panel_html("neutral", f"{SECTIONS[6]} · {V.ROLE_SHORT[role]}", ob) + _panel_html("neutral", SECTIONS[13], rc, "actors for this agent type") + "</div>")
    p.append(_panel_html("neutral", "How this is scored", scoring_html(a), "deterministic · no LLM in the scoring").replace(f"--c:{V.INK};--t:#F3F2F7", f"--c:{V.INK};--t:#F7F6FB"))
    p.append("</div>" + _foot_html(a, 2) + "</div>")
    p.append(_FIT_JS + "</body></html>")
    return "".join(p)


def granular_total(a: Assessment) -> int:
    return sum(len(c.get("controls", [])) for c in a.cf)
