"""Render an Assessment as a visual two-page report: Markdown, printable HTML (inline SVG) and PDF (see pdf.py)."""
from __future__ import annotations

import html

from . import policy
from . import visual as V
from .intake import AGENT_TYPES, ROLES
from .rules import Assessment

SECTIONS = [
    "Context profile",
    "Tier and why",
    "TRUSTABLE highlights",
    "Top failures and risks",
    "Governance controls (GC)",
    "Technical controls (CF)",
    "Role obligations",
    "Who approves, owns and audits",
    "Regulatory hooks",
    "Red flags and stop condition",
    "How this is scored",
]
MAX_HOOKS = 4   # per region on the visual report (all are in the Markdown / JSON)
MAX_OBLIG = 6


def _version() -> str:
    from . import __version__
    return __version__


def clip(s: str, n: int) -> str:
    s = " ".join(str(s).split())
    return s if len(s) <= n else s[: n - 1].rsplit(" ", 1)[0] + "…"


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


def guide_line(a: Assessment) -> str:
    g = a.closest_guide
    if not g:
        return ""
    if g.get("close", True):
        return f"Closest reference guide: {g['name']} (`{g['id']}`)."
    return "No close reference guide among the curated use-case guides; the controls come from the rules engine alone."


def to_json(a: Assessment, narrative: str | None = None) -> str:
    """Full machine-readable export: every selected control (including the full 'also applies' list and the
    canonical statements), the intake with the user's verbatim source text, and the policy notice."""
    import json
    from . import data as D
    d = a.to_dict()
    for s in d.get("steps", []):
        c = D.control(s["id"]) or {}
        s["statement"] = c.get("statement", "")
    out = {"generator": f"agentic_governance {_version()}", "policy_notice": policy.SHORT, "data_sha256": a.data_sha256,
           "narrative": narrative, "narrative_note": "LLM-written; does not set the tier or controls." if narrative else None,
           "assessment": d}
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
    if i.get("assumptions"):
        L += ["", "**Assumptions to confirm** (inferred, not stated in the description you gave):", ""] + [f"- {x}" for x in i["assumptions"]]
    L += ["", f"**Tier {a.tier}: {a.tier_name}** · {AGENT_TYPES.get(i['agent_type'], i['agent_type'])} · {ROLES[role].split(':')[0]}", ""]
    if narrative:
        L += ["## Summary", "", narrative.strip(), "", "> Summary written by an LLM around the deterministic result below. It does not set the tier or the controls.", ""]
    for w in a.warnings:
        L.append(f"> Note: {w}")
    L += [f"## {SECTIONS[0]}", "", V.chips_md(i), ""] + V.meters_md(i) + [""]
    L.append("Tier score composition: " + " · ".join(f"{s['label']} {s['pct']}%" for s in V.score_segments(a)) + f" (score {a.score}/18)")
    L += ["", f"## {SECTIONS[1]}", "", " ".join(a.tier_reasons), "", f"_{a.agent_focus}_", ""]
    L += [f"## {SECTIONS[2]}", ""] + [f"- **{t['letter']} {t['name']}** ({t['kind'].lower()}): {t['line']}" for t in a.trustable] + [""]
    L += [f"## {SECTIONS[3]}", ""] + [f"- **F{c['id']} {c['name']}**" + (f": {c['question']}" if c.get("question") else "")
                                      + (f" _e.g. {'; '.join(c['examples'])}_" if c.get("examples") else "") for c in a.categories] + [""]
    L += [f"## {SECTIONS[4]}", ""] + [f"{n}. **{s['id']} {s['title']}**: {s['step']}" + (f" _Evidence: {s['evidence']}_" if s.get("evidence") else "")
                                      for n, s in enumerate(a.steps, 1)]
    if a.also_applies:
        shown = also_shown(a)
        rest = len(a.also_applies) - len(shown)
        L += ["", "Also applies (ranked by the top risks): " + ", ".join(f"{x['id']} {x['title']}" for x in shown) + "."
              + (f" {rest} more in the JSON export." if rest > 0 else "")]
    L += ["", f"## {SECTIONS[5]} ({cf_count(a)})", ""]
    L += [f"{n}. **{c['code']} {c['name']}**" + (f" ({cf_sub(c)})" if cf_sub(c) else "") + f": {c.get('purpose', '')}"
          + (f" _At Tier {a.tier}: {c['at_tier']}._" if c.get("at_tier") else "")
          + (f" Owner: {c['owner']}." if c.get("owner") else "") for n, c in enumerate(a.cf, 1)] + [""]
    L += [f"## {SECTIONS[6]}", "", a.role_framing, ""]
    L += [f"- **{o['who']}:** {o['text']} ({', '.join(o['gc'])})" for o in a.role_obligations] + [""]
    L += [f"## {SECTIONS[7]}", "", f"- **Approves (accepts residual risk):** {a.approver}", f"- **Owns:** {a.owner}",
          f"- **Reporting:** {a.reporting}", f"- **Audit:** {a.audit}"]
    if a.role_duties:
        L.append("- **Who does what:** " + "; ".join(f"{r}: {', '.join(ids)}" for r, ids in a.role_duties.items()))
    L += ["", f"## {SECTIONS[8]}", "", "**India**", ""] + [_hook_md(h) for h in a.hooks_india]
    L += ["", "**Global**", ""] + [_hook_md(h) for h in a.hooks_global] + [""]
    L += [f"## {SECTIONS[9]}", "", "**Red flags**", ""] + [f"- {r}" for r in a.red_flags]
    L += ["", f"**Stop condition:** {a.stop}", ""]
    if guide_line(a):
        L.append(f"_{guide_line(a)}_")
    from . import scoring as SC
    L += ["", SC.as_markdown().replace("**Score** = sum", f"**This report:** {a.score}/{SC.max_score()}, Tier {a.tier}." + (f" Steps, owners and hooks from the reference use case '{a.guide_used}'; the tier is the engine's." if a.guide_used else "") + "\n\n**Score** = sum")]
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


def _item_html(badge: str, color: str, name: str, desc: str, sub: str = "", small: bool = False) -> str:
    e = html.escape
    return (f"<div class='it{' sm' if small else ''}'><b class='id' style='background:{color}'>{e(badge)}</b><div class='t'>"
            + (f"<b>{e(name)}.</b> " if name else "") + e(desc) + (f"<span class='s'>{e(sub)}</span>" if sub else "") + "</div></div>")


def _foot_html(a: Assessment, page: int) -> str:
    e = html.escape
    left = (f"<span><b>{e(policy.TITLE)}.</b> {e(policy.SHORT)}</span>" if page == 2
            else f"<span>{e(policy.TITLE)}: guidance only, not compliance evidence. Full notice on page 2.</span>")
    return (f"<div class='foot'>{left}<span style='text-align:right'><span class='pg'>Page {page} of 2</span><br>"
            f"agentic_governance {_version()} · data {a.data_sha256[:8]}</span></div>")


def scoring_html(a: Assessment | None = None) -> str:
    from . import scoring as SC
    e = html.escape

    def md_b(s: str) -> str:  # **bold** -> <b>
        parts = e(s).split("**")
        return "".join(f"<b>{p}</b>" if k % 2 else p for k, p in enumerate(parts))
    rows = "".join(f"<tr><td>{e(f)}</td><td>{e(lv)}</td><td>max {mx}</td></tr>" for f, lv, mx in SC.factor_rows())
    this = f" This report: {a.score}/{SC.max_score()}, Tier {a.tier}." if a else ""
    if a is not None and a.guide_used:
        this += f" Steps, owners and hooks from the reference use case '{a.guide_used}'; the tier is the engine's."
    out = [f"<div class='scn'><p><i>{e(SC.INTRO)}</i></p><table class='sc'>{rows}</table>",
           f"<p><b>Score</b> = sum of the seven factors, 0-{SC.max_score()}. <b>Cut-offs:</b> {e(SC.cutoffs())}.{this}</p>",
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
    if i.get("assumptions"):
        p.append("<div class='desc' style='margin-top:1mm'><b>Assumptions to confirm:</b> " + e(" · ".join(i["assumptions"])) + "</div>")
    p.append(f"</div><div class='badges'><span class='badge' style='background:{tc};color:{V.text_on(tc)}'>Tier {a.tier} · {e(a.tier_name)}</span><br>"
             f"<span class='badge' style='background:{V.INK};color:#fff'>{e(V.AGENT_TYPES_SHORT[i['agent_type']])} agent</span><br>"
             f"<span class='badge' style='background:{V.VIOLET};color:#fff'>{e(V.ROLE_SHORT[role])}</span></div></div>")
    for w in a.warnings:
        p.append(f"<div class='note'>{e(w)}</div>")
    if narrative:
        p.append(f"<div class='note'><b>Summary (LLM-written, does not set the tier or controls):</b> {e(narrative)}</div>")
    p.append("<div style='margin-top:2mm'>" + V.profile_svg(a) + "</div>" + V.chips_html(i))
    p.append(f"<div class='why'><b>Tier and why.</b> {e(' '.join(a.tier_reasons))} <i style='color:#4A4560'>{e(a.agent_focus)}</i></div>")
    t_items = "".join(_item_html(t["letter"], LETTER_COLOR.get(t["id"], V.VIOLET), t["name"], t["line"], small=True) for t in a.trustable)
    r_items = "".join(_item_html(f"F{c['id']}", V.RED, c["name"], c.get("question", ""),
                                 ("e.g. " + "; ".join(c.get("examples", []))) if c.get("examples") else "") for c in a.categories)
    p.append("<div class='cols'>" + _panel_html("neutral", SECTIONS[2], t_items) + _panel_html("risk", SECTIONS[3], r_items, "ranked by weight") + "</div>")
    p.append(f"<div class='cells'><div><b>Approves</b>{e(a.approver)}</div><div><b>Owns</b>{e(a.owner)}</div>"
             f"<div><b>Reporting</b>{e(a.reporting)}</div><div><b>Audit</b>{e(a.audit)}</div></div>")
    hk = "".join(_item_html("IN", V.VIOLET, "", h["text"], h.get("label", "")) for h in a.hooks_india[:MAX_HOOKS]) + \
        "".join(_item_html("Global", V.INK, "", h["text"], h.get("label", "")) for h in a.hooks_global[:MAX_HOOKS])
    n_more = max(0, len(a.hooks_india) - MAX_HOOKS) + max(0, len(a.hooks_global) - MAX_HOOKS)
    p.append(_panel_html("neutral", SECTIONS[8], hk, "India first, then global" + (f" · +{n_more} in full report" if n_more else ""), two=True))
    ob = "".join(_item_html(o["who"][:3].upper(), V.MAGENTA if o["who"] == "Provider" else V.VIOLET, o["who"], o["text"],
                            ", ".join(o["gc"]) + (("  ·  " + ", ".join(o["src"])) if o.get("src") else "")) for o in obligations_view(a))
    p.append(_panel_html("neutral", f"{SECTIONS[6]} · {V.ROLE_SHORT[role]}",
                         f"<div class='s' style='grid-column:1/-1;font-size:7pt;color:#3b3650;margin-bottom:1.6mm'>{e(a.role_framing)}</div>" + ob, two=True))
    p.append("<div class='flags'><b>RED FLAGS</b>" + "".join(f"<span>{e(r)}</span>" for r in a.red_flags[:4]) + "</div>")
    p.append(f"<div class='stop'>Stop condition: {e(a.stop)}</div>")
    p.append("</div>" + _foot_html(a, 1) + "</div>")
    # ---------------- page 2
    p.append("<div class='page'><div class='in'>")
    p.append(f"<div class='kick' style='margin-bottom:2.5mm'>{e(i['name'])} · Tier {a.tier} {e(a.tier_name)} · "
             f"{e(V.AGENT_TYPES_SHORT[i['agent_type']])} agent · {e(V.ROLE_SHORT[role])}</div>")
    more = also_more(a)
    g_items = "".join(_item_html(s["id"], V.VIOLET, s["title"], s["step"], ("Evidence: " + s["evidence"]) if s.get("evidence") else "") for s in a.steps)
    p.append(_panel_html("gc", f"{SECTIONS[4]} · {len(a.steps)} must-have steps", g_items, e(more)))
    sel = {c["code"] for c in a.cf}
    sq = "<span class='sq'>" + "".join(f"<i class='{'on' if f'CF-{k + 1}' in sel else ''}' title='CF-{k + 1}'></i>" for k in range(14)) + "</span>"
    c_items = "".join(_item_html(c["code"], V.MAGENTA if c.get("elevated", True) else "#8A829E", c["name"], c.get("purpose", ""),
                                 " · ".join(x for x in [cf_sub(c), f"At Tier {a.tier}: {c['at_tier']}" if c.get("at_tier") else "",
                                                        f"Owner: {c['owner']}" if c.get("owner") else ""] if x))
                      for c in a.cf)
    p.append(_panel_html("cf", f"{SECTIONS[5]} · {cf_count(a)}", c_items, sq))
    p.append(_panel_html("neutral", "How this is scored", scoring_html(a), "deterministic · no LLM in the scoring").replace(f"--c:{V.INK};--t:#F3F2F7", f"--c:{V.INK};--t:#F7F6FB"))
    p.append("</div>" + _foot_html(a, 2) + "</div>")
    p.append(_FIT_JS + "</body></html>")
    return "".join(p)
