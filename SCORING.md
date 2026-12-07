# How this is scored

The tier uses the 10 contextual risk dimensions (D1-D10) of the NASSCOM tiering and the site's tier calculator. The engine is deterministic: the same intake always gives the same result, and an LLM (if used) never changes the tier or the controls.

| Dimension | Derived score (0-3) from the intake | Max |
|---|---|---|
| D1 Autonomy | suggests 0, approve each 1, within limits 2, broad discretion 3 | 3 |
| D2 Impact (override) | highest action impact (read 0; write, message, code, credits/refunds 1; production, spend, moving money, people, public services 2), +1 when irreversible decisions about people are taken without per-action approval, citizens at scale are affected, or it operates a critical function without per-action approval | 3 |
| D3 Reversibility (override) | reversible 0, partly 1, irreversible 2 (3 without per-action approval); 3 when it commits spend in negotiation with other agents without per-action approval | 3 |
| D4 Scale | small team 0, many internal or few external 1, public / customers 2, citizens 3 | 3 |
| D5 Users (override) | internal 0, few external 1, public / customers 2, citizens 3; money actions at least the money band (under USD 1k 0, under 25k 1, 25k or more 2; no limit stated 1) | 3 |
| D6 Data (override) | public 0, internal 1, confidential or personal 2, sensitive personal 3 | 3 |
| D7 Tools (override) | highest tool (read 0; write, message, decisions, credits/refunds 1; code, public services, spend 2; production, moving money 3) | 3 |
| D8 Environment | production 1, +1 for web, APIs, external agents or DPI, +1 for external agents or DPI without per-action approval | 3 |
| D9 Sector (override) | general, technology 0; manufacturing, retail 1; HR, education 2; BFSI, insurance, health, public sector, telecom, energy and utilities, pharma and life sciences, other critical infrastructure 3 | 3 |
| D10 Consequences (override) | as D2's action level, +1 for irreversible decisions about people without per-action approval or decisions about citizens at scale; money actions at least the money band + 1 | 3 |

**Score** = sum of D1-D10, 0-30. **Tier cut-offs:** 0-7 Tier 1, 8-15 Tier 2, 16-23 Tier 3, 24-30 Tier 4. Any override dimension (D2, D3, D5, D6, D7, D9, D10) at exactly 3 sets at least Tier 3. D2, D3 and D10 all at 3 (severe, irreversible and lasting harm) sets Tier 4.

Anchors: each dimension's score-0 and score-3 descriptions are the site's text; the score-1 and score-2 descriptions are interpolated (owner to confirm).

**Minimum tiers** (applied after the score; the higher tier wins):

- Explicit D-scores in the intake (confirmed by the user, with an evidence quote for scores of 2 or 3) replace the derived ones.
- Decisions about people, or any DPI connection: at least Tier 3.
- Irreversible actions without per-action approval: at least Tier 3.
- Operating a critical function (an essential service) without per-action approval, moving money or committing spend with broad discretion, or acting for citizens at scale through DPI: Tier 4.
- Open / ambient agents: at least Tier 3, and Tier 4 with broad discretion or when they move money, commit spend or change production.
- Coding agents that change production with broad discretion: at least Tier 3.
- Providers of platform or open / ambient agents used beyond a small internal team: at least Tier 2.

- **Binding rule and levers.** The rule that sets the tier is named on page 1. Levers change one dimension by one level and re-run the same rules (lowering a dimension also lifts the minimum tier that rests on it); only changes that move the tier are shown.
- **Top risks.** Each of the 18 failure categories starts at 0, with Governance & Oversight and Instruction & Goal at +1. Points are added by triggers (autonomy, each tool or action, personal data, external agents, DPI, web or APIs, third-party model), by the agent type (e.g. open / ambient adds weaponisation, containment, deception) and by the role (provider adds capability, honest reporting and governance; deployer adds human oversight and outcome). The six highest are shown.
- **Governance controls (GC).** A control is eligible when your tier reaches its minimum tier; some depend instead on a condition (vendor use, personal data, DPI, EU high-risk use); people-facing ones (GC-9.x) only when people outside the team are affected. Agent-type and role controls are added. The must-have list (5 / 7 / 8 / 9 steps for Tiers 1-4) starts with GC-2.1, GC-2.3 and GC-5.2 (plus GC-6.3 at Tier 4), then two agent-type and two role controls, then controls for each tool, action or connection, then the eligible controls that overlap most with the top risks. Of the rest, the 8 closest to the top risks are shown as also applying (all in JSON).
- **Technical controls (CF).** The CF families linked to the selected GC steps, plus CF-1 and CF-10 always, CF-9 and CF-11 when the agent acts on its own or at Tier 3+, CF-3 and CF-8 for write, production, money or people actions, CF-4 to CF-7 for code, CF-6 for web or DPI, CF-2 for external agents or DPI, CF-12 and CF-13 at Tier 3+, and the agent-type and role sets. Families a use-case trait triggers are marked elevated and listed first; the rest are baseline. Under each family, the granular controls (66 in all) for this agent type that every agent needs or whose minimum tier is reached are listed.
- **TRUSTABLE highlights.** Each selected GC step adds 1 to the TRUSTABLE elements of its family. Context adds more (e.g. provider role raises Transparent, autonomy raises Enforceable & Intervenable). The five highest are shown in TRUSTABLE order.
- **Reference use cases.** With a curated guide selected, its steps, owners and hooks are used; the tier still comes from the engine and the report warns if they differ. Otherwise the closest guide is named only when its similarity is 0.65 or more and it is in the same business domain (domain 0.35; then the riskiest action, distinctive actions, agent type and sector; generic read / write actions are ignored). A guide from a different domain is never offered; below 0.65 the report says there is no close reference guide and links to the site's agent-type chapter.
- **EU AI Act Annex III.** With the EU in scope, an intake that places the use in employment (4(a)/(b)), credit scoring (5(b)) or public benefits (5(a)) is stated as high-risk with the Art. 26 deployer duties; insurance (5(c), life and health pricing only) stays conditional.
- **Contextual text (optional LLM).** With an LLM, each selected control gets text written for this use case within the fixed controls. A validator drops unknown or unselected ids, puts accepted additions under 'suggested by analysis' (never must-haves), refuses drops of mandatory controls, keeps other drop proposals listed as 'flagged for reviewer', enforces length budgets and falls back to the canonical statement on any failure.
