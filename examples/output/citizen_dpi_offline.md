# Governance report: State welfare-scheme assistant
_Helps citizens check eligibility, fetch documents via DigiLocker and submit scheme applications._

**Tier 4: Critical** · Platform agent (created via the UI of an AI platform) · Deployer

## Context profile

`Type: Platform` `Role: Deployer` `3rd-party model: Yes` `Tool: Public services` `Tool: External messages` `Link: DPI` `Jurisdiction: IN`

| Factor | Level | Selected |
|---|---|---|
| Autonomy | ■■■□ | Within limits |
| Reversibility | ■■□ | Partly |
| Tools & actions | ■■■■ | Money / people |
| Data sensitivity | ■■■■■ | Sensitive |
| Users affected | ■■■■■ | Citizens |
| Sector | ■■■□ | Public sector |
| External / DPI | ■■■ | Agents / DPI |

Tier score composition: Autonomy 13% · Actions / tools 20% · Data sensitivity 13% · Sector 13% · Users affected / scale 20% · External connections 13% · Reversibility 7% (score 15/18)

## Tier and why

Score 15/18 across seven factors gives Tier 4.

_Easy to create, easy to sprawl: shadow agents, connector permissions and platform changes you do not control._

## TRUSTABLE highlights

- **T Transparent** (principle): Tell people they are dealing with an agent and on whose behalf, in every outbound message.
- **U User-Centric** (principle): People affected by its outcomes get a human, a reason and a route to contest and redress.
- **T Traceable** (principle): Preserve correlated logs across providers and counterparties so any action can be reconstructed.
- **A Accountable & Auditable** (condition): A named owner answers for it; independent verification before go-live.
- **E Enforceable & Intervenable** (condition): A tested kill switch and containment playbook; people can stop it within the drill time.

## Top failures and risks

- **F8 Communication & Interface**: Can the agent correctly communicate with other agents, tools, systems and humans? _e.g. Message loss/duplication; Protocol mismatch; API contract mismatch_
- **F13 Outcome & Impact**: What happens as a result? _e.g. Harmful action; Unintended external effect; Financial loss_
- **F18 Consent, revocation & conduct toward third parties**: Whose permission, and does withdrawal work? _e.g. Action after revocation; Consent not obtained; Third-party notification failure_
- **F3 Data & Knowledge**: What information is the agent working with? _e.g. Stale or poisoned data; Biased data; Data provenance failure_
- **F5 Skill & Capability**: What capability is the agent using? _e.g. Incorrect or missing skill; Skill version drift; Skill instruction drift_
- **F12 Human Oversight**: Can humans effectively supervise the system? _e.g. Automation bias; Over-reliance; Approval fatigue_

## Governance controls (GC)

1. **GC-1.3 Acceptable use, prohibited use and shadow agents**: Publish acceptable and prohibited uses for agents (e.g. no impersonation, no covert persuasion, no autonomous decisions on people without review). _Evidence: Policy published; shadow-agent scans run; findings closed within SLA._
2. **GC-2.1 Named owner, intake and tiering**: Register every agent with a named accountable owner, its purpose and principal, and a tier from the D1–D10 assessment before build or procurement. _Evidence: Every registry entry has an owner, tier and intake record._
3. **GC-2.3 Risk-acceptance authority and go-live gate**: Residual risk is accepted at the level set by tier: Tier 1 agent owner; Tier 2 AI Governance Committee delegate; Tier 3 AI Governance Committee; Tier 4 board risk committee, after independent verification (GC-6.3). _Evidence: Signed acceptance at the right level for each live agent._
4. **GC-3.1 Vendor and component due diligence**: Assess vendors, models, agent platforms, MCP servers and skills for security, evaluation evidence, data use, sub-processors and incident history before use. _Evidence: Due-diligence record per component; critical gaps resolved before go-live._
5. **GC-5.2 Regulatory clock matrix**: Maintain the reporting clocks that apply: CERT-In within 6 hours of noticing a reportable cyber incident; DPDP personal-data breach intimation to the Data Protection Board and affected persons; sector regulators; EU AI Act Art. 73 (15 days; 2 days for widespread or critical-infrastructure incidents; 10 days for a death) with deployers informing providers under Art. 26. _Evidence: Matrix current; drills show clocks can be met._
6. **GC-6.3 Independent third-party verification**: An independent assurer verifies Critical agents before go-live and at least annually, including containment and scope claims. _Evidence: Independent report on file before go-live._
7. **GC-6.4 Verification of limits for agents on digital public infrastructure**: Agents connected to DPI have their authorised limits (scope, rate, data access) independently verified before connection and after material change. _Evidence: Verification report per DPI connection._
8. **GC-8.1 Agent inventory and governance record**: Keep an inventory of agents with owner, tier, purpose, principal, tools, data, vendors, approvals, exceptions and changes. _Evidence: Inventory reconciles with runtime discovery._
9. **GC-9.1 AI and principal disclosure**: Tell people when they interact with an agent and on whose behalf it acts; label agent-generated outbound messages. _Evidence: Disclosure present in every channel._

Also applies (ranked by the top risks): GC-1.4 Ethics and impact review, GC-7.2 AI impact assessment (ISO/IEC 42005), GC-9.2 Human access, contest and grievance redress, GC-10.1 Know Your Agent, GC-5.4 Post-incident review and disclosure, GC-9.4 Remediation and compensation, GC-6.2 Agent control testing, GC-9.3 Consent and data-principal rights. 22 more in the JSON export.

## Technical controls (CF) (13 of 14 apply, 7 elevated)

1. **CF-2 Cryptographic Agent Identity** (Elevated for this use case: interacts with external agents or DPI): Each agent is a first-class, cryptographically verifiable principal, distinct from its human user, with a lifecycle. _At Tier 4: Attested identity for every agent and counterpart; identity revocation tested._ Owner: Platform & Deployer.
2. **CF-6 Egress & Network Control** (Elevated for this use case: reaches the internet or DPI): Outbound network access is denied by default and allowed per destination, and every allowed endpoint is treated as a capability grant, with identity and provenance checks rather than domain checks alone. _At Tier 4: Per-session allowlists; all egress inspected and logged synchronously._ Owner: Platform & Deployer.
3. **CF-8 Policy-as-Code at Gateway** (Elevated for this use case: decides about people or delivers public services): Every tool call passes through a gateway that evaluates machine-readable policy outside the model (allow, deny or escalate), enforces budgets, and inspects untrusted inputs and tool returns. _At Tier 4: Synchronous blocking; control/data-flow separation for highest-risk flows._ Owner: Platform & Deployer.
4. **CF-9 Approval Gates & Human Oversight** (Elevated for this use case: acts without per-action approval): Human approval is required for actions in defined scopes (irreversible, external, financial, sensitive data), autonomy expands only on evidence, and oversight quality is measured. _At Tier 4: Fresh human authorisation per irreversible action; dual control._ Owner: Deployer.
5. **CF-10 Correlated Logging & Traceability** (Elevated for this use case: handles sensitive personal data): Every agent run produces a correlated, tamper-evident trail across model, tools, skills, policy decisions, approvals and egress, exportable by the deployer and retained to legal requirements. _At Tier 4: Tamper-evident logs; real-time correlation across agents; regulator-ready evidence._ Owner: Platform & Deployer.
6. **CF-11 Runtime Trajectory Monitoring** (Elevated for this use case: acts without per-action approval): Monitors read reasoning (where available), actions and outputs across the whole trajectory, raise severity-graded alerts, and can pause sessions. _At Tier 4: Synchronous trajectory monitors with pause; canaries and tripwires; monitor red-teaming._ Owner: Lab & Platform.
7. **CF-12 Evaluation & Adversarial Red-Teaming** (Elevated for this use case: decides about people or delivers public services): The deployed scaffold, tools and permissions are tested before release and on every material change. _At Tier 4: Independent third-party assurance; monitor and control evaluations._ Owner: Deployer & Auditor.
8. **CF-1 Registry & Named Ownership** (Baseline at this tier): Every agent in production is known, has a named accountable owner, a declared purpose and legal basis, a risk tier, and a record of approved changes. _At Tier 4: Continuous registry reconciliation; independent audit of ownership and tiering._ Owner: Deployer.
9. **CF-3 Least Privilege & JIT Credentials** (Baseline at this tier): Agents get the narrowest authority, data and memory scope needed for the task, for the shortest time, through delegated (not shared) credentials. _At Tier 4: Fresh authorisation per irreversible action; standing privileges prohibited._ Owner: Platform & Deployer.
10. **CF-5 Execution Sandboxing** (Baseline at this tier): Agent-generated code and tool execution run in an isolated container, OS sandbox or VM with controlled filesystem and network. _At Tier 4: Hardened VM isolation with independent assurance; no production credentials in any harness._ Owner: Platform.
11. **CF-7 Tool & Skill Allowlists** (Baseline at this tier): Each agent runs only declared, approved tools, connectors, MCP servers and skills, pinned to versions and verified for provenance, as recorded in a manifest. _At Tier 4: Independent review of every tool and skill change before rollout._ Owner: Deployer.
12. **CF-13 Agent Incident Response & Containment** (Baseline at this tier): Agents can be stopped, together with their sub-agents, in a way they cannot block. _At Tier 4: Tested kill and revocation drills; notification timelines; cross-vendor disclosure._ Owner: Deployer.
13. **CF-14 Retirement & Decommissioning** (Baseline at this tier): An agent is retired deliberately. _At Tier 4: Independent verification of decommissioning; evidence retained for audit._ Owner: Deployer.

## Role obligations

As deployer you answer for how the agent is used, overseen and explained to the people it affects. Under the EU AI Act a deployer uses an AI system under its authority (Art. 3(4)); Art. 26 lists deployer duties for high-risk systems.

- **Deployer:** Use-case risk and impact assessment before go-live; record the tier (GC-2.1, GC-7.2)
- **Deployer:** Assign competent human oversight with authority to stop the agent (GC-1.5, GC-2.3)
- **Deployer:** Tell affected people they are dealing with an AI agent and on whose behalf (GC-9.1)
- **Deployer:** Human access, contest and grievance redress for affected people (GC-9.2)
- **Deployer:** Vendor due diligence and contract terms with the provider (GC-3.1, GC-3.2)
- **Deployer:** Keep logs and records you control for the required retention period (GC-8.1, GC-8.2)
- **Deployer:** Report incidents to regulators on the clock and inform the provider (GC-5.2)

## Who approves, owns and audits

- **Approves (accepts residual risk):** Board risk committee, after independent verification
- **Owns:** A named accountable agent owner in the business function (first line)
- **Reporting:** Monthly to the board risk committee; continuous monitoring; incidents escalated immediately
- **Audit:** Independent verification before go-live and at least annually
- **Who does what:** AI Governance Committee: GC-1.3, GC-2.1, GC-2.3; Executive (CRO/CISO/DPO): GC-1.3, GC-3.1, GC-8.1; Agent Owner: GC-2.1, GC-3.1, GC-8.1, GC-9.1; Board: GC-2.3; Regulator-facing: GC-5.2, GC-6.4; External Assurer: GC-6.3, GC-6.4; Internal Audit: GC-6.3

## Regulatory hooks

**India**

- CERT-In Directions: report cyber incidents within 6 hours of noticing; keep logs for a rolling 180 days. ([source](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf))
- DPDP Act and Rules 2025: notice, consent, data-principal rights and breach intimation. ([source](https://egazette.gov.in/WriteReadData/2025/267647.pdf))
- CERT-In AI security auditing guidelines: test permission overreach, approval bypass and emergency stop. ([source](https://www.thehindu.com/business/Industry/cert-in-calls-for-testing-ai-agents-for-unauthorised-tool-use-privilege-abuse/article71668646.ece))
- IIT Madras experts (op-ed) recommend independent verification of DPI-connected agents and provider incident reporting. ([source](https://www.newindianexpress.com/opinion/2026/Oct/22/the-urgency-for-a-large-well-armed-ai-defence-force))
- India AI Governance Guidelines (MeitY): accountability, audit trails and grievance redress. ([source](https://psa.gov.in/CMS/web/sites/default/files/publication/India%20Al%20Governance%20Guidelines%205%C2%A0Nov%C2%A02025.pdf))

**Global**

- IMDA Model AI Governance Framework for Agentic AI: bound risks, human accountability, technical controls. ([source](https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf))
- NIST AI RMF GOVERN: policies, accountability, workforce and third parties. ([source](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf))
- ISO/IEC 42001: run the agent inside a certified AI management system; record your role (provider, user or both) in its scope. ([source](https://www.iso.org/standard/42001))

## Red flags and stop condition

**Red flags**

- Agents created on the platform that are not in the inventory (shadow agents)
- Complaints that messages were misleading or unwanted
- Submissions the citizen did not confirm
- Calls to DPI above authorised scope or rate
- Personal data appears in logs, prompts or another user's session
- Permissions or tools grow without a change review
- The agent's self-reported results disagree with system records

**Stop condition:** Pause the agent on any action outside its authorised scope, any unreported incident, or if it cannot be stopped within the drill time; disconnect it from DPI immediately on any out-of-scope action or data exposure. Resume only after root cause, fix and re-approval by: Board risk committee, after independent verification.

_Closest reference guide: Citizen / public-service agent on DPI (`citizen-dpi`)._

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

**This report:** 15/18, Tier 4.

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
