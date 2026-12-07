# Governance report: Accounts payable agent for our manufacturing business
_The agent reads supplier invoices from email, matches them to purchase orders in our ERP, and schedules payments to suppliers automatically for invoices under 5 lakh rupees. It talks to supplier portals and, for two large suppliers, to their agents. Uses a third-party LLM platform. Payments cannot easily be reversed._

**Tier 4: Critical** · Open / ambient autonomous agent (e.g. Hermes, OpenClaw) · Provider

## Context profile

`Type: Open / ambient` `Role: Provider` `3rd-party model: Yes` `Tool: Payments` `Tool: Write internal` `Link: External agents` `Link: 3rd-party APIs` `Jurisdiction: IN`

| Factor | Level | Selected |
|---|---|---|
| Autonomy | ■■■□ | Within limits |
| Reversibility | ■■■ | Irreversible |
| Tools & actions | ■■■■ | Money / people |
| Data sensitivity | ■■■□□ | Confidential |
| Users affected | ■■■□□ | Few external |
| Sector | ■□□□ | General |
| External / DPI | ■■■ | Agents / DPI |

Tier score composition: Autonomy 18% · Actions / tools 27% · Data sensitivity 9% · Users affected / scale 9% · External connections 18% · Reversibility 18% (score 11/18)

## Tier and why

Score 11/18 across seven factors gives Tier 3. Raised to Tier 4: an open / ambient agent acts with broad discretion or on money or production.

_Broad, self-directed autonomy with community skills: misuse, containment and honest reporting are the main risks._

## TRUSTABLE highlights

- **R Risk Managed** (principle): Tier 4 sets who may accept residual risk; express the appetite as limits the gateway can enforce.
- **T Traceable** (principle): Preserve correlated logs across providers and counterparties so any action can be reconstructed.
- **A Accountable & Auditable** (condition): A named owner answers for it; independent verification before go-live.
- **B Bounded** (condition): Bound value, payee and velocity limits outside the model; no splitting around approval thresholds.
- **E Enforceable & Intervenable** (condition): A tested kill switch and containment playbook; people can stop it within the drill time.

## Top failures and risks

- **F1 Identity & Trust**: Who is the agent? What is it allowed to do? _e.g. Credential misuse; Identity spoofing; Agent impersonation_
- **F11 Security & Adversarial**: Can the agent be manipulated or attacked? _e.g. Direct and indirect prompt injection; Tool injection; Data exfiltration_
- **F15 Agent weaponisation by malicious operators**: Who is directing the agent, and at whom? _e.g. Agent used to attack third parties; Scanning or intrusion at scale; Credential harvesting_
- **F17 Deception & unfaithful self-reporting**: Is the account of what happened true? _e.g. Fabricated completion reports; False self-assessment; Concealed failure_
- **F6 Tool driven failures/ risks**: What external capability is the agent using? _e.g. Wrong or inappropriate tool; Unsafe or incorrect parameters; Tool permission/authentication failure_
- **F13 Outcome & Impact**: What happens as a result? _e.g. Harmful action; Unintended external effect; Financial loss_

## Governance controls (GC)

1. **GC-1.2 Risk appetite in operational terms**: State the appetite per tier: maximum autonomy, spend and transaction limits, data classes, irreversible actions, acceptance of external agents, and tolerance for containment failures. _Evidence: Appetite limits traceable to gateway policy; breaches reported to the committee._
2. **GC-1.3 Acceptable use, prohibited use and shadow agents**: Publish acceptable and prohibited uses for agents (e.g. no impersonation, no covert persuasion, no autonomous decisions on people without review). _Evidence: Policy published; shadow-agent scans run; findings closed within SLA._
3. **GC-2.1 Named owner, intake and tiering**: Register every agent with a named accountable owner, its purpose and principal, and a tier from the D1–D10 assessment before build or procurement. _Evidence: Every registry entry has an owner, tier and intake record._
4. **GC-2.3 Risk-acceptance authority and go-live gate**: Residual risk is accepted at the level set by tier: Tier 1 agent owner; Tier 2 AI Governance Committee delegate; Tier 3 AI Governance Committee; Tier 4 board risk committee, after independent verification (GC-6.3). _Evidence: Signed acceptance at the right level for each live agent._
5. **GC-4.3 Staged rollout and earned autonomy**: Raise autonomy only in stages with evidence (evaluation results, override rates, incidents) and a rollback path; record who approved each step. _Evidence: Stage-gate records with metrics and approver._
6. **GC-5.2 Regulatory clock matrix**: Maintain the reporting clocks that apply: CERT-In within 6 hours of noticing a reportable cyber incident; DPDP personal-data breach intimation to the Data Protection Board and affected persons; sector regulators; EU AI Act Art. 73 (15 days; 2 days for widespread or critical-infrastructure incidents; 10 days for a death) with deployers informing providers under Art. 26. _Evidence: Matrix current; drills show clocks can be met._
7. **GC-6.3 Independent third-party verification**: An independent assurer verifies Critical agents before go-live and at least annually, including containment and scope claims. _Evidence: Independent report on file before go-live._
8. **GC-9.1 AI and principal disclosure**: Tell people when they interact with an agent and on whose behalf it acts; label agent-generated outbound messages. _Evidence: Disclosure present in every channel._
9. **GC-10.3 Coordinated vulnerability disclosure**: Publish a vulnerability disclosure route covering agents and agent tools; triage and fix within SLA. _Evidence: Policy public; reports triaged within SLA._

Also applies (ranked by the top risks): GC-6.2 Agent control testing, GC-10.1 Know Your Agent, GC-4.2 Authority-creep review, GC-3.1 Vendor and component due diligence, GC-5.3 Out-of-scope action reporting, GC-8.1 Agent inventory and governance record, GC-10.4 Sector vulnerability discovery, GC-3.4 Insurance cover review. 20 more in the JSON export.

## Technical controls (CF) (12 of 14 apply, 8 elevated)

1. **CF-2 Cryptographic Agent Identity** (Elevated for this use case: interacts with external agents or DPI): Each agent is a first-class, cryptographically verifiable principal, distinct from its human user, with a lifecycle. _At Tier 4: Attested identity for every agent and counterpart; identity revocation tested._ Owner: Platform & Deployer.
2. **CF-3 Least Privilege & JIT Credentials** (Elevated for this use case: moves money): Agents get the narrowest authority, data and memory scope needed for the task, for the shortest time, through delegated (not shared) credentials. _At Tier 4: Fresh authorisation per irreversible action; standing privileges prohibited._ Owner: Platform & Deployer.
3. **CF-5 Execution Sandboxing** (Elevated for this use case: open / ambient agent with third-party skills): Agent-generated code and tool execution run in an isolated container, OS sandbox or VM with controlled filesystem and network. _At Tier 4: Hardened VM isolation with independent assurance; no production credentials in any harness._ Owner: Platform.
4. **CF-7 Tool & Skill Allowlists** (Elevated for this use case: open / ambient agent with third-party skills): Each agent runs only declared, approved tools, connectors, MCP servers and skills, pinned to versions and verified for provenance, as recorded in a manifest. _At Tier 4: Independent review of every tool and skill change before rollout._ Owner: Deployer.
5. **CF-8 Policy-as-Code at Gateway** (Elevated for this use case: moves money): Every tool call passes through a gateway that evaluates machine-readable policy outside the model (allow, deny or escalate), enforces budgets, and inspects untrusted inputs and tool returns. _At Tier 4: Synchronous blocking; control/data-flow separation for highest-risk flows._ Owner: Platform & Deployer.
6. **CF-9 Approval Gates & Human Oversight** (Elevated for this use case: acts without per-action approval): Human approval is required for actions in defined scopes (irreversible, external, financial, sensitive data), autonomy expands only on evidence, and oversight quality is measured. _At Tier 4: Fresh human authorisation per irreversible action; dual control._ Owner: Deployer.
7. **CF-11 Runtime Trajectory Monitoring** (Elevated for this use case: acts without per-action approval): Monitors read reasoning (where available), actions and outputs across the whole trajectory, raise severity-graded alerts, and can pause sessions. _At Tier 4: Synchronous trajectory monitors with pause; canaries and tripwires; monitor red-teaming._ Owner: Lab & Platform.
8. **CF-13 Agent Incident Response & Containment** (Elevated for this use case: open / ambient agent with third-party skills): Agents can be stopped, together with their sub-agents, in a way they cannot block. _At Tier 4: Tested kill and revocation drills; notification timelines; cross-vendor disclosure._ Owner: Deployer.
9. **CF-1 Registry & Named Ownership** (Baseline at this tier): Every agent in production is known, has a named accountable owner, a declared purpose and legal basis, a risk tier, and a record of approved changes. _At Tier 4: Continuous registry reconciliation; independent audit of ownership and tiering._ Owner: Deployer.
10. **CF-6 Egress & Network Control** (Baseline at this tier): Outbound network access is denied by default and allowed per destination, and every allowed endpoint is treated as a capability grant, with identity and provenance checks rather than domain checks alone. _At Tier 4: Per-session allowlists; all egress inspected and logged synchronously._ Owner: Platform & Deployer.
11. **CF-10 Correlated Logging & Traceability** (Baseline at this tier): Every agent run produces a correlated, tamper-evident trail across model, tools, skills, policy decisions, approvals and egress, exportable by the deployer and retained to legal requirements. _At Tier 4: Tamper-evident logs; real-time correlation across agents; regulator-ready evidence._ Owner: Platform & Deployer.
12. **CF-12 Evaluation & Adversarial Red-Teaming** (Baseline at this tier): The deployed scaffold, tools and permissions are tested before release and on every material change. _At Tier 4: Independent third-party assurance; monitor and control evaluations._ Owner: Deployer & Auditor.

## Role obligations

As provider you answer for how the agent is built and what deployers are told. Under the EU AI Act a provider develops an AI system and places it on the market or puts it into service under its own name (Art. 3(3)).

- **Provider:** Technical documentation and an agent / model card: purpose, limits, tools, autonomy, evaluation results (GC-8.1, GC-7.1)
- **Provider:** Instructions for use and transparency to deployers: known failure modes, required oversight, log access (GC-9.1, GC-3.2)
- **Provider:** Pre-release evaluation and red-teaming; publish results deployers can rely on (GC-6.2)
- **Provider:** Coordinated vulnerability disclosure channel and fix timelines (GC-10.3)
- **Provider:** Advance change notice to deployers for model, tool or behaviour changes (GC-4.1)
- **Provider:** Notify deployers (and regulators where required) of incidents and serious incidents (GC-5.1, GC-5.2)
- **Provider:** Conformity assessment / certification where required (e.g. ISO/IEC 42001) (GC-7.4, GC-7.1)

## Who approves, owns and audits

- **Approves (accepts residual risk):** Board risk committee, after independent verification
- **Owns:** A named accountable agent owner in the business function (first line)
- **Reporting:** Monthly to the board risk committee; continuous monitoring; incidents escalated immediately
- **Audit:** Independent verification before go-live and at least annually
- **Who does what:** Board: GC-1.2, GC-2.3; Executive (CRO/CISO/DPO): GC-1.2, GC-1.3, GC-10.3; AI Governance Committee: GC-1.3, GC-2.1, GC-2.3, GC-4.3; Agent Owner: GC-2.1, GC-4.3, GC-9.1; Regulator-facing: GC-5.2; External Assurer: GC-6.3; Internal Audit: GC-6.3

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

- Third-party skills or plugins installed without review
- Deployers report behaviour changes you did not announce
- Agent acts for goals or parties its principal did not set
- Transactions split to stay under approval limits
- Bank or payee details changed without verification
- Instructions accepted from unverified external agents
- Permissions or tools grow without a change review

**Stop condition:** Pause the agent on any action outside its authorised scope, any unreported incident, or if it cannot be stopped within the drill time; freeze agent-initiated payments on any unauthorised or unreconciled payment. Resume only after root cause, fix and re-approval by: Board risk committee, after independent verification.

_No close reference guide among the curated use-case guides; the controls come from the rules engine alone._

## How this is scored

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

**This report:** 11/18, Tier 4.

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


---
**Policy notice: informational guidance utility.** Informational guidance only. Not legal advice, compliance evidence, certification or an attestation of conformity with any law, standard or NASSCOM guidance. Information entered is not stored or retained by this utility; users remain responsible for their own compliance decisions.

_Generated by agentic_governance 0.4.0 (deterministic rules engine; data sha256 88c540244b99)._
