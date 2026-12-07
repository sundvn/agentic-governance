# Governance report: Accounts payable agent for our manufacturing business
_The agent reads supplier invoices from email, matches them to purchase orders in our ERP, and schedules payments to suppliers automatically for invoices under 5 lakh rupees. It talks to supplier portals and, for two large suppliers, to their agents. Uses a third-party LLM platform. Payments cannot easily be reversed._

**Tier 3: Enhanced** · Engineered agent (built with code and agentic AI frameworks) · Deployer

> Tier 3 because D3 Reversibility = 3 (override: at least Tier 3) (+2 more).

## D1-D10 profile

`Type: Engineered` `Role: Deployer` `3rd-party model: Yes` `Tool: Payments` `Tool: Write internal` `Link: External agents` `Link: 3rd-party APIs` `Jurisdiction: IN`

| Dimension | Score (0-3) | Override | Anchor for this score |
|---|---|---|---|
| D1 Autonomy | ■■■□ 2 |  | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. _(interpolated anchor; owner to confirm)_ |
| D2 Impact | ■■■□ 2 | override dimension | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. _(interpolated anchor; owner to confirm)_ |
| D3 Reversibility | ■■■■ 3 | **override at 3** | Permanent data deletion, unrecoverable wire transfer, or irreversible harm |
| D4 Scale | ■■□□ 1 |  | Limited: closer to the score-0 anchor; some exposure, bounded or occasional. _(interpolated anchor; owner to confirm)_ |
| D5 Users | ■■□□ 1 | override dimension | Limited: closer to the score-0 anchor; some exposure, bounded or occasional. _(interpolated anchor; owner to confirm)_ |
| D6 Data | ■■■□ 2 | override dimension | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. _(interpolated anchor; owner to confirm)_ |
| D7 Tools | ■■■■ 3 | **override at 3** | Privileged external APIs, shell/CLI execution, production state modification |
| D8 Environment | ■■■■ 3 |  | Dynamic live production with open connectivity, untrusted inputs & strict regulation |
| D9 Sector | ■□□□ 0 | override dimension | Unregulated low-criticality internal productivity workflow |
| D10 Consequences | ■■■□ 2 | override dimension | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. _(interpolated anchor; owner to confirm)_ |

Sum 19/30 · composition: D1 11% · D2 11% · D3 16% · D4 5% · D5 5% · D6 11% · D7 16% · D8 16% · D10 11%

## Tier and why

Score 19/30 across D1-D10 gives Tier 3.

**Binding:** D3 Reversibility = 3 (override: at least Tier 3); D7 Tools = 3 (override: at least Tier 3); minimum Tier 3: it can take irreversible actions without per-action approval.

_Custom orchestration, memory and tool wiring are yours to test, log and change-control._

## Tier levers

- No single one-level change lowers Tier 3.

## Interaction setting

- **Agent-to-agent** (C11, D5 inheritance and E1 correlation): An error or untrusted instruction can propagate through multiple handoffs; no single agent sees the full chain. Safeguards: Delegation map, Scoped roles, Trace logs.
- **Agent-to-business** (G8 contracts and F-7): One mistaken step can trigger downstream actions such as changing records or sending transactions. Safeguards: Tool limits, Checkpoints, Audit trail.

## TRUSTABLE highlights

- **R Risk Managed** (principle): Tier 3 sets who may accept residual risk; express the appetite as limits the gateway can enforce.
- **T Traceable** (principle): Preserve correlated logs across providers and counterparties so any action can be reconstructed.
- **A Accountable & Auditable** (condition): A named owner answers for it; internal audit tests the controls on a risk-based plan.
- **B Bounded** (condition): Bound value, payee and velocity limits outside the model; no splitting around approval thresholds.
- **L Longitudinal Runtime Oversight** (condition): Watch trajectories, KRIs and authority creep continuously; re-tier on material change.

## Top failures and risks

- **F1 Identity & Trust**: Who is the agent? What is it allowed to do? _e.g. Credential misuse; Identity spoofing; Agent impersonation_  
  Incident: [Asana MCP server bug exposed data across organisations](https://www.bleepingcomputer.com/news/security/asana-warns-mcp-ai-feature-exposed-customer-data-to-other-orgs/) (Jun 2025; evidence: Vendor-confirmed)
- **F6 Tool driven failures/ risks**: What external capability is the agent using? _e.g. Wrong or inappropriate tool; Unsafe or incorrect parameters; Tool permission/authentication failure_  
  Incident: [Perplexity Comet: hidden web-page instructions hijack the agentic browser](https://brave.com/blog/comet-prompt-injection/) (Aug 2025; evidence: Corroborated)
- **F12 Human Oversight**: Can humans effectively supervise the system? _e.g. Automation bias; Over-reliance; Approval fatigue_  
  Incident: [Anthropic Claude agent lost money running vending machine at WSJ headquarters](https://incidentdatabase.ai/cite/1313/) (Dec 2025; evidence: Vendor-confirmed)
- **F13 Outcome & Impact**: What happens as a result? _e.g. Harmful action; Unintended external effect; Financial loss_  
  Incident: [Anthropic Report Details Claude Misuse for Influence Operations, Credential Stuffing, Recruitment Fraud, and Malware Development](https://incidentdatabase.ai/cite/1054/) (2025-04-23; evidence: Vendor-confirmed)
- **F9 Memory, Context & State**: What does it retain and how does state evolve? _e.g. Memory corruption; Stale memory; Memory contamination_  
  Incident: [Gemini CLI deleted user files after misinterpreting command sequence](https://incidentdatabase.ai/cite/1178/) (Jul 2025; evidence: Reported (hedged))
- **F7 Orchestration & Planning**: How does the agent coordinate its activities? _e.g. Race condition; Deadlock; Retry cascade_  
  Incident: [ServiceNow Now Assist: second-order prompt injection recruits more privileged agents](https://appomni.com/ao-labs/ai-agent-to-agent-discovery-prompt-injection/) (Nov 2025; evidence: Vendor-confirmed)

## Who approves, owns and reports

- **Approves (accepts residual risk):** AI Governance Committee
- **Owns:** A named accountable agent owner in the business function (first line)
- **Reporting:** Quarterly KRI and incident report to the committee; quarterly control testing
- **Audit:** Annual internal audit plus quarterly control testing
- **Who does what:** Board: GC-1.2, GC-2.3; Executive (CRO/CISO/DPO): GC-1.2, GC-3.1, GC-8.1; Agent Owner: GC-2.1, GC-3.1, GC-4.1, GC-8.1; AI Governance Committee: GC-2.1, GC-2.3, GC-4.1; Regulator-facing: GC-5.2; Internal Audit: GC-6.1

## Governance controls (GC)

1. **GC-1.2 Risk appetite in operational terms**: State the appetite per tier: maximum autonomy, spend and transaction limits, data classes, irreversible actions, acceptance of external agents, and tolerance for containment failures. _Evidence: Appetite limits traceable to gateway policy; breaches reported to the committee._
2. **GC-2.1 Named owner, intake and tiering**: Register every agent with a named accountable owner, its purpose and principal, and a tier from the D1–D10 assessment before build or procurement. _Evidence: Every registry entry has an owner, tier and intake record._
3. **GC-2.3 Risk-acceptance authority and go-live gate**: Residual risk is accepted at the level set by tier: Tier 1 agent owner; Tier 2 AI Governance Committee delegate; Tier 3 AI Governance Committee; Tier 4 board risk committee, after independent verification (GC-6.3). _Evidence: Signed acceptance at the right level for each live agent._
4. **GC-3.1 Vendor and component due diligence**: Assess vendors, models, agent platforms, MCP servers and skills for security, evaluation evidence, data use, sub-processors and incident history before use. _Evidence: Due-diligence record per component; critical gaps resolved before go-live._
5. **GC-4.1 Material-change register and re-approval**: Define material changes (model, tools, permissions, autonomy, data, memory, workflow); log them; re-assess the tier and re-approve at the original acceptance level. _Evidence: Changes logged; re-approvals match the tier._
6. **GC-5.2 Regulatory clock matrix**: Maintain the reporting clocks that apply: CERT-In within 6 hours of noticing a reportable cyber incident; DPDP personal-data breach intimation to the Data Protection Board and affected persons; sector regulators; EU AI Act Art. 73 (15 days; 2 days for widespread or critical-infrastructure incidents; 10 days for a death) with deployers informing providers under Art. 26. _Evidence: Matrix current; drills show clocks can be met._
7. **GC-6.1 Risk-based internal audit**: Include agentic AI in the internal audit universe and plan by tier; test governance (GC) and technical (CF) controls. _Evidence: Audit plan covers all Tier 2+ agents on cycle._
8. **GC-8.1 Agent inventory and governance record**: Keep an inventory of agents with owner, tier, purpose, principal, tools, data, vendors, approvals, exceptions and changes. _Evidence: Inventory reconciles with runtime discovery._

Also applies (ranked by the top risks): GC-6.2 Agent control testing, GC-4.2 Authority-creep review, GC-2.2 Three lines aligned to risk management, GC-1.4 Ethics and impact review, GC-1.5 AI literacy and overseer competence, GC-2.5 Board reporting and KRIs, GC-4.3 Staged rollout and earned autonomy, GC-7.2 AI impact assessment (ISO/IEC 42005). 19 more in the JSON export.

## Technical controls (CF) (10 of 14 apply, 5 elevated)

1. **CF-2 Cryptographic Agent Identity** (Elevated for this use case: interacts with external agents or DPI): Each agent is a first-class, cryptographically verifiable principal, distinct from its human user, with a lifecycle. _At Tier 3: Delegation binding on every action; signed A2A cards where agents interact._ Owner: Platform & Deployer.
   - Granular controls (3): ▲ CF-2.1 Agent identity (first-class principal); ▲ CF-2.2 A2A / inter-agent security; ▲ CF-2.3 Delegation binding on every action
2. **CF-3 Least Privilege & JIT Credentials** (Elevated for this use case: moves money): Agents get the narrowest authority, data and memory scope needed for the task, for the shortest time, through delegated (not shared) credentials. _At Tier 3: Rule of Two; label-aware retrieval; JIT elevation with approval._ Owner: Platform & Deployer.
   - Granular controls (6): ▲ CF-3.1 Least privilege, delegated authorisation, short-lived credentials; ▲ CF-3.2 MCP security; ▲ CF-3.3 Capability-combination rule (Agents Rule of Two); ▲ CF-3.4 Data minimisation through mounts and file modes; ▲ CF-3.6 Memory scoping and admin controls; CF-3.5 Sensitivity-label-aware retrieval and DLP
3. **CF-8 Policy-as-Code at Gateway** (Elevated for this use case: moves money): Every tool call passes through a gateway that evaluates machine-readable policy outside the model (allow, deny or escalate), enforces budgets, and inspects untrusted inputs and tool returns. _At Tier 3: Tool-return inspection; injection detection on all untrusted content._ Owner: Platform & Deployer.
   - Granular controls (6): ▲ CF-8.1 Policy-as-code enforcement outside the model; ▲ CF-8.2 Policy-as-code governance baselines; ▲ CF-8.4 Budgets and limits (time, tokens, spend, rate, delegation); ▲ CF-8.6 Input/output and exchange safety classifiers (probabilistic); ▲ CF-8.7 Live inspection of tool returns (probabilistic); CF-8.5 Prompt-injection detection on all untrusted content (probabilistic)
4. **CF-9 Approval Gates & Human Oversight** (Elevated for this use case: acts without per-action approval): Human approval is required for actions in defined scopes (irreversible, external, financial, sensitive data), autonomy expands only on evidence, and oversight quality is measured. _At Tier 3: Risk-targeted HITL with measured oversight indicators; watch mode._ Owner: Deployer.
   - Granular controls (5): ▲ CF-9.1 Risk-based confirmation gates for consequential actions; ▲ CF-9.2 Model-based auto-reviewers (to counter approval fatigue); ▲ CF-9.3 Watch mode / attended operation; ▲ CF-9.4 Graduated, earned autonomy and admin-constrained modes; ▲ CF-9.5 Measured oversight indicators
5. **CF-11 Runtime Trajectory Monitoring** (Elevated for this use case: acts without per-action approval): Monitors read reasoning (where available), actions and outputs across the whole trajectory, raise severity-graded alerts, and can pause sessions. _At Tier 3: Near-real-time trajectory monitoring; memory-poisoning defences; online evaluation._ Owner: Lab & Platform.
   - Granular controls (3): ▲ CF-11.1 CoT and action monitoring (synchronous and asynchronous); ▲ CF-11.3 Online quality evaluation in production; ▲ CF-11.4 Memory and context poisoning defences
6. **CF-1 Registry & Named Ownership** (Baseline at this tier): Every agent in production is known, has a named accountable owner, a declared purpose and legal basis, a risk tier, and a record of approved changes. _At Tier 3: Quarterly review of registry, tier and vendor evidence._ Owner: Deployer.
   - Granular controls (7): CF-1.1 Agent registry / inventory; CF-1.2 Named ownership and allocation of accountability; CF-1.3 Contextual risk tiering recorded against each agent; CF-1.4 Change management and re-approval on reassessment triggers; CF-1.5 AI management system and risk frameworks; CF-1.6 Vendor and contract controls; CF-1.7 Legal-basis and purpose binding (India)
7. **CF-7 Tool & Skill Allowlists** (Baseline at this tier): Each agent runs only declared, approved tools, connectors, MCP servers and skills, pinned to versions and verified for provenance, as recorded in a manifest. _At Tier 3: Supply-chain signing/ML-BOM; re-verification of remote tools._ Owner: Deployer.
   - Granular controls (4): CF-7.1 Tool and command allowlists; admin-enforced configuration; CF-7.2 Skill governance (vetting, scanning, version pinning); CF-7.3 Supply-chain integrity (models, tools, configuration); CF-7.4 Re-verification of remote tools after approval
8. **CF-10 Correlated Logging & Traceability** (Baseline at this tier): Every agent run produces a correlated, tamper-evident trail across model, tools, skills, policy decisions, approvals and egress, exportable by the deployer and retained to legal requirements. _At Tier 3: SOC/SIEM integration; tool-I/O and policy-decision logs._ Owner: Platform & Deployer.
   - Granular controls (4): CF-10.1 Agent-native tracing on shared semantic conventions; CF-10.2 Compliance and audit logs, retention, export APIs; CF-10.3 SOC integration (SIEM, EDR, AI-assisted triage); CF-10.4 Minimum agent log schema and independent action record
9. **CF-12 Evaluation & Adversarial Red-Teaming** (Baseline at this tier): The deployed scaffold, tools and permissions are tested before release and on every material change. _At Tier 3: Adaptive, multi-attempt (k-attempt) testing; red teaming; quarterly audits._ Owner: Deployer & Auditor.
   - Granular controls (8): CF-12.1 Enterprise acceptance and failure-rate testing; CF-12.12 Management-system certification; CF-12.2 Adaptive and multi-attempt testing; CF-12.3 Trajectory and agentic-security benchmarks; CF-12.4 Red teaming (internal, external, government, bounty); CF-12.7 Production-derived evaluations; CF-12.10 Open evaluation tooling; CF-12.11 Agentic threat modelling
10. **CF-13 Agent Incident Response & Containment** (Baseline at this tier): Agents can be stopped, together with their sub-agents, in a way they cannot block. _At Tier 3: Scripted containment actions; incident coding to the 18 categories._ Owner: Deployer.
   - Granular controls (4): CF-13.1 Interruptibility, pause and kill switch; CF-13.2 Incident response and disclosure; CF-13.3 Agent containment actions; CF-13.4 Incident and near-miss taxonomy shared across vendor boundaries

_▲ = granular control elevated for this use case (its family is elevated and it addresses a top risk). 50 of 66 granular controls apply._

## Role obligations

As deployer you answer for how the agent is used, overseen and explained to the people it affects. Under the EU AI Act a deployer uses an AI system under its authority (Art. 3(4)); Art. 26 lists deployer duties for high-risk systems.

- **Deployer:** Use-case risk and impact assessment before go-live; record the tier (GC-2.1, GC-7.2)
- **Deployer:** Assign competent human oversight with authority to stop the agent (GC-1.5, GC-2.3)
- **Deployer:** Tell affected people they are dealing with an AI agent and on whose behalf (GC-9.1)
- **Deployer:** Human access, contest and grievance redress for affected people (GC-9.2)
- **Deployer:** Vendor due diligence and contract terms with the provider (GC-3.1, GC-3.2)
- **Deployer:** Keep logs and records you control for the required retention period (GC-8.1, GC-8.2)
- **Deployer:** Report incidents to regulators on the clock and inform the provider (GC-5.2)

## RACI excerpt

| Activity | Foundation Model Provider | Tool / Skill Publisher | Integrator | Deployer | Auditor | Affected Person |
|---|---|---|---|---|---|---|
| Authority & Entitlement Granting | I | I | C | A/R | I | — |
| Gateway & Policy Configuration | I | I | C | A | I | — |
| Runtime Trajectory Monitoring | C | I | C | A/R | C | — |
| Incident Notification & Disclosure | R | C | C | A | I | I |
| User Disclosure & Notice | I | I | C | A/R | I | I |
| System Change & Model Updates | R | C | C | A | I | — |

_R responsible · A accountable · C consulted · I informed. Actors relevant to this agent type; the full 9-actor RACI is on the site._

## Regulatory hooks

**India**

- CERT-In Directions: report cyber incidents within 6 hours of noticing; keep logs for a rolling 180 days. ([source](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf))
- CERT-In AI security auditing guidelines: test permission overreach, approval bypass and emergency stop. ([source](https://www.thehindu.com/business/Industry/cert-in-calls-for-testing-ai-agents-for-unauthorised-tool-use-privilege-abuse/article71668646.ece))
- India AI Governance Guidelines (MeitY): accountability, audit trails and grievance redress. ([source](https://psa.gov.in/CMS/web/sites/default/files/publication/India%20Al%20Governance%20Guidelines%205%C2%A0Nov%C2%A02025.pdf))

**Global**

- IMDA Model AI Governance Framework for Agentic AI: bound risks, human accountability, technical controls. ([source](https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf))
- NIST AI RMF GOVERN: policies, accountability, workforce and third parties. ([source](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf))
- ISO/IEC 42001: run the agent inside a certified AI management system; record your role (provider, user or both) in its scope. ([source](https://www.iso.org/standard/42001))

## Red flags and stop condition

**Red flags**

- Plans loop, fork or call tools outside the designed workflow
- Transactions split to stay under approval limits
- Bank or payee details changed without verification
- Instructions accepted from unverified external agents
- Permissions or tools grow without a change review
- The agent's self-reported results disagree with system records

**Stop condition:** Pause the agent on any action outside its authorised scope, any unreported incident, or if it cannot be stopped within the drill time; freeze agent-initiated payments on any unauthorised or unreconciled payment. Resume only after root cause, fix and re-approval by: AI Governance Committee.

_Closest reference guide: Procurement / accounts-payable agent (`procurement-ap`)._

## How this is scored

The tier uses the 10 contextual risk dimensions (D1-D10) of the NASSCOM tiering and the site's tier calculator. The engine is deterministic: the same intake always gives the same result, and an LLM (if used) never changes the tier or the controls.

| Dimension | Derived score (0-3) from the intake | Max |
|---|---|---|
| D1 Autonomy | suggests 0, approve each 1, within limits 2, broad discretion 3 | 3 |
| D2 Impact (override) | highest action impact (read 0; write, message, code 1; production, money, people, public services 2), +1 when irreversible decisions about people are taken without per-action approval, citizens at scale are affected, or it acts in critical infrastructure | 3 |
| D3 Reversibility (override) | reversible 0, partly 1, irreversible 2 (3 without per-action approval) | 3 |
| D4 Scale | small team 0, many internal or few external 1, public / customers 2, citizens 3 | 3 |
| D5 Users (override) | internal 0, few external 1, public / customers 2, citizens 3 | 3 |
| D6 Data (override) | public 0, internal 1, confidential or personal 2, sensitive personal 3 | 3 |
| D7 Tools (override) | highest tool (read 0; write, message, decisions 1; code, public services 2; production, payments 3) | 3 |
| D8 Environment | production 1, +1 for web, APIs, external agents or DPI, +1 for external agents or DPI without per-action approval | 3 |
| D9 Sector (override) | general, technology 0; HR 2; BFSI, insurance, health, public sector, critical infrastructure 3 | 3 |
| D10 Consequences (override) | as D2's action level, +1 for irreversible decisions about people without per-action approval or decisions about citizens at scale | 3 |

**This report:** sum 19/30, Tier 3.

**Score** = sum of D1-D10, 0-30. **Tier cut-offs:** 0-7 Tier 1, 8-15 Tier 2, 16-23 Tier 3, 24-30 Tier 4. Any override dimension (D2, D3, D5, D6, D7, D9, D10) at exactly 3 sets at least Tier 3. D2, D3 and D10 all at 3 (severe, irreversible and lasting harm) sets Tier 4.

Anchors: each dimension's score-0 and score-3 descriptions are the site's text; the score-1 and score-2 descriptions are interpolated (owner to confirm).

**Minimum tiers** (applied after the score; the higher tier wins):

- Explicit D-scores in the intake (confirmed by the user, with an evidence quote for scores of 2 or 3) replace the derived ones.
- Decisions about people, or any DPI connection: at least Tier 3.
- Irreversible actions without per-action approval: at least Tier 3.
- Autonomous action in critical infrastructure, payments with broad discretion, or acting for citizens at scale through DPI: Tier 4.
- Open / ambient agents: at least Tier 3, and Tier 4 with broad discretion or on payments or production.
- Coding agents that change production with broad discretion: at least Tier 3.
- Providers of platform or open / ambient agents used beyond a small internal team: at least Tier 2.

- **Binding rule and levers.** The rule that sets the tier is named on page 1. Levers change one dimension by one level and re-run the same rules (lowering a dimension also lifts the minimum tier that rests on it); only changes that move the tier are shown.
- **Top risks.** Each of the 18 failure categories starts at 0, with Governance & Oversight and Instruction & Goal at +1. Points are added by triggers (autonomy, each tool or action, personal data, external agents, DPI, web or APIs, third-party model), by the agent type (e.g. open / ambient adds weaponisation, containment, deception) and by the role (provider adds capability, honest reporting and governance; deployer adds human oversight and outcome). The six highest are shown.
- **Governance controls (GC).** A control is eligible when your tier reaches its minimum tier; some depend instead on a condition (vendor use, personal data, DPI, EU high-risk use); people-facing ones (GC-9.x) only when people outside the team are affected. Agent-type and role controls are added. The must-have list (5 / 7 / 8 / 9 steps for Tiers 1-4) starts with GC-2.1, GC-2.3 and GC-5.2 (plus GC-6.3 at Tier 4), then two agent-type and two role controls, then controls for each tool, action or connection, then the eligible controls that overlap most with the top risks. Of the rest, the 8 closest to the top risks are shown as also applying (all in JSON).
- **Technical controls (CF).** The CF families linked to the selected GC steps, plus CF-1 and CF-10 always, CF-9 and CF-11 when the agent acts on its own or at Tier 3+, CF-3 and CF-8 for write, production, money or people actions, CF-4 to CF-7 for code, CF-6 for web or DPI, CF-2 for external agents or DPI, CF-12 and CF-13 at Tier 3+, and the agent-type and role sets. Families a use-case trait triggers are marked elevated and listed first; the rest are baseline. Under each family, the granular controls (66 in all) for this agent type that every agent needs or whose minimum tier is reached are listed.
- **TRUSTABLE highlights.** Each selected GC step adds 1 to the TRUSTABLE elements of its family. Context adds more (e.g. provider role raises Transparent, autonomy raises Enforceable & Intervenable). The five highest are shown in TRUSTABLE order.
- **Reference use cases.** With a curated guide selected, its steps, owners and hooks are used; the tier still comes from the engine and the report warns if they differ. Otherwise the closest guide is named only when its similarity is 0.5 or more (generic read / write actions are ignored; distinctive actions, the riskiest action, agent type, sector and who is affected weigh most); below that the report says there is no close reference guide.
- **EU AI Act Annex III.** With the EU in scope, an intake that places the use in employment (4(a)/(b)), credit scoring (5(b)) or public benefits (5(a)) is stated as high-risk with the Art. 26 deployer duties; insurance (5(c), life and health pricing only) stays conditional.
- **Contextual text (optional LLM).** With an LLM, each selected control gets text written for this use case within the fixed controls. A validator drops unknown or unselected ids, puts accepted additions under 'suggested by analysis' (never must-haves), refuses drops of mandatory controls, keeps other drop proposals listed as 'flagged for reviewer', enforces length budgets and falls back to the canonical statement on any failure.


---
**Policy notice: informational guidance utility.** Informational guidance only. Not legal advice, compliance evidence, certification or an attestation of conformity with any law, standard or NASSCOM guidance. Information entered is not stored or retained by this utility; users remain responsible for their own compliance decisions.

_Generated by agentic_governance 0.5.0 (deterministic rules engine; data sha256 5997f46b3865)._
