# How this is scored

A simplified seven-factor version of the 10 contextual risk dimensions in the NASSCOM tiering. The engine is deterministic: the same intake always gives the same result, and an LLM (if used) never changes the tier or the controls.

| Factor | Levels and points | Max |
|---|---|---|
| Autonomy | suggests 0; approve each 1; within limits 2; broad discretion 3 | 3 |
| Tools & actions (highest selected) | read only 0; write internal / external messages 1; run code / change production 2; payments / decisions on people / public services 3 | 3 |
| Data sensitivity | public / internal 0; confidential / personal 1; sensitive 2 | 2 |
| Sector | general / technology 0; HR 1; BFSI / insurance / health / public sector 2; critical infrastructure 3 | 3 |
| Users affected | small team 0; many internal / few external 1; public / customers 2; citizens at scale 3 | 3 |
| External / DPI (highest selected) | none 0; web / third-party APIs 1; external agents / DPI 2 | 2 |
| Reversibility | reversible 0; partly 1; irreversible 2 | 2 |

**Score** = sum of the seven factors, 0-18. **Tier cut-offs:** 0-4 Tier 1, 5-8 Tier 2, 9-12 Tier 3, 13-18 Tier 4.

**Minimum tiers** (applied after the score; the higher tier wins):

- Decisions about people, or any DPI connection: at least Tier 3.
- Irreversible actions without per-action approval: at least Tier 3.
- Autonomous action in critical infrastructure, payments with broad discretion, or acting for citizens at scale through DPI: Tier 4.
- Open / ambient agents: at least Tier 3, and Tier 4 with broad discretion or on payments or production.
- Coding agents that change production with broad discretion: at least Tier 3.
- Providers of platform or open / ambient agents used beyond a small internal team: at least Tier 2.

- **Top risks.** Each of the 18 failure categories starts at 0, with Governance & Oversight and Instruction & Goal at +1. Points are added by triggers (autonomy, each tool or action, personal data, external agents, DPI, web or APIs, third-party model), by the agent type (e.g. open / ambient adds weaponisation, containment, deception) and by the role (provider adds capability, honest reporting and governance; deployer adds human oversight and outcome). The six highest are shown.
- **Governance controls (GC).** A control is eligible when your tier reaches its minimum tier; some depend instead on a condition (vendor use, personal data, DPI, EU high-risk use); people-facing ones (GC-9.x) only when people outside the team are affected. Agent-type and role controls are added. The must-have list (5 / 7 / 8 / 9 steps for Tiers 1-4) starts with GC-2.1, GC-2.3 and GC-5.2 (plus GC-6.3 at Tier 4), then two agent-type and two role controls, then controls for each tool, action or connection, then the eligible controls that overlap most with the top risks. Of the rest, the 8 closest to the top risks are shown as also applying (all in JSON).
- **Technical controls (CF).** The CF families linked to the selected GC steps, plus CF-1 and CF-10 always, CF-9 and CF-11 when the agent acts on its own or at Tier 3+, CF-3 and CF-8 for write, production, money or people actions, CF-4 to CF-7 for code, CF-6 for web or DPI, CF-2 for external agents or DPI, CF-12 and CF-13 at Tier 3+, and the agent-type and role sets. Families a use-case trait triggers are marked elevated and listed first; the rest are baseline.
- **TRUSTABLE highlights.** Each selected GC step adds 1 to the TRUSTABLE elements of its family. Context adds more (e.g. provider role raises Transparent, autonomy raises Enforceable & Intervenable). The five highest are shown in TRUSTABLE order.
- **Reference use cases.** With a curated guide selected, its steps, owners and hooks are used; the tier still comes from the engine and the report warns if they differ. Otherwise the closest guide is named only when its similarity is 0.5 or more (generic read / write actions are ignored; distinctive actions, the riskiest action, agent type, sector and who is affected weigh most); below that the report says there is no close reference guide.
- **EU AI Act Annex III.** With the EU in scope, an intake that places the use in employment (4(a)/(b)), credit scoring (5(b)) or public benefits (5(a)) is stated as high-risk with the Art. 26 deployer duties; insurance (5(c), life and health pricing only) stays conditional.
