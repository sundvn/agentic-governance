# Governance report: Accounts payable agent for our manufacturing business
_The agent reads supplier invoices from email, matches them to purchase orders in our ERP, and schedules payments to suppliers automatically for invoices under 5 lakh rupees. It talks to supplier portals and, for two large suppliers, to their agents. Uses a third-party LLM platform. Payments cannot easily be reversed._

**Tier 3: Enhanced** · Engineered agent (built with code and agentic AI frameworks) · Deployer

## Context profile

`Type: Engineered` `Role: Deployer` `3rd-party model: Yes` `Tool: Payments` `Tool: Write internal` `Link: External agents` `Link: 3rd-party APIs` `Jurisdiction: IN`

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

Score 11/18 across seven factors gives Tier 3.

_Custom orchestration, memory and tool wiring are yours to test, log and change-control._

## TRUSTABLE highlights

- **R Risk Managed** (principle): Tier 3 sets who may accept residual risk; express the appetite as limits the gateway can enforce.
- **T Traceable** (principle): Preserve correlated logs across providers and counterparties so any action can be reconstructed.
- **A Accountable & Auditable** (condition): A named owner answers for it; internal audit tests the controls on a risk-based plan.
- **B Bounded** (condition): Bound value, payee and velocity limits outside the model; no splitting around approval thresholds.
- **L Longitudinal Runtime Oversight** (condition): Watch trajectories, KRIs and authority creep continuously; re-tier on material change.

## Top failures and risks

- **F1 Identity & Trust**: Who is the agent? What is it allowed to do? _e.g. Credential misuse; Identity spoofing; Agent impersonation_
- **F6 Tool driven failures/ risks**: What external capability is the agent using? _e.g. Wrong or inappropriate tool; Unsafe or incorrect parameters; Tool permission/authentication failure_
- **F12 Human Oversight**: Can humans effectively supervise the system? _e.g. Automation bias; Over-reliance; Approval fatigue_
- **F13 Outcome & Impact**: What happens as a result? _e.g. Harmful action; Unintended external effect; Financial loss_
- **F9 Memory, Context & State**: What does it retain and how does state evolve? _e.g. Memory corruption; Stale memory; Memory contamination_
- **F7 Orchestration & Planning**: How does the agent coordinate its activities? _e.g. Race condition; Deadlock; Retry cascade_

## Governance controls (GC)

1. **GC-1.2 Risk appetite in operational terms**: Set spend and payment limits per transaction, supplier and day in the risk appetite; encode in policy-as-code. _Evidence: Appetite limits traceable to gateway policy; breaches reported to the committee._
2. **GC-2.3 Risk-acceptance authority and go-live gate**: Committee accepts residual risk; finance controller is the named owner. _Evidence: Signed acceptance at the right level for each live agent._
3. **GC-10.1 Know Your Agent**: Verify supplier agents and bank-detail changes before acting (Know Your Agent). _Evidence: Unverified inbound requests blocked in gateway logs._
4. **GC-4.3 Staged rollout and earned autonomy**: Start with human approval for every payment; raise autonomy only on evidence. _Evidence: Stage-gate records with metrics and approver._
5. **GC-5.1 Agent incident taxonomy and escalation**: Classify payment errors, duplicate payments and fraud attempts as incidents with kill rights. _Evidence: Incidents coded to F1–F18; escalation times met._
6. **GC-6.2 Agent control testing**: Test approval bypass, limit evasion and invoice-injection quarterly. _Evidence: Test results with remediation tracked._
7. **GC-3.4 Insurance cover review**: Check crime and cyber cover responds to agent-initiated payment loss. _Evidence: Annual cover review; gaps accepted or treated._

Also applies: GC-2.1 Named owner, intake and tiering, GC-3.1 Vendor and component due diligence, GC-4.1 Material-change register and re-approval, GC-5.2 Regulatory clock matrix, GC-6.1 Risk-based internal audit, GC-9.2 Human access, contest and grievance redress, GC-1.1 Agentic AI policy and board mandate, GC-1.3 Acceptable use, prohibited use and shadow agents, GC-1.4 Ethics and impact review, GC-1.5 AI literacy and overseer competence, GC-2.2 Three lines aligned to risk management, GC-2.4 Exceptions with expiry, GC-2.5 Board reporting and KRIs, GC-3.2 Contract clauses and liability allocation, GC-3.3 Ongoing monitoring; limit, suspend or replace, GC-4.2 Authority-creep review, GC-5.3 Out-of-scope action reporting, GC-5.4 Post-incident review and disclosure, GC-7.1 AI management system (ISO/IEC 42001), GC-7.2 AI impact assessment (ISO/IEC 42005), GC-7.3 Security and privacy management alignment, GC-8.1 Agent inventory and governance record, GC-8.2 Retention schedule, GC-8.3 Cross-provider log preservation, GC-9.1 AI and principal disclosure, GC-9.4 Remediation and compensation, GC-10.2 Information sharing, GC-10.3 Coordinated vulnerability disclosure.

## Technical controls (CF) (8 of 14 apply)

1. **CF-2 Cryptographic Agent Identity**: Each agent is a first-class, cryptographically verifiable principal, distinct from its human user, with a lifecycle. _At Tier 3: Delegation binding on every action; signed A2A cards where agents interact._ Owner: Platform & Deployer.
2. **CF-3 Least Privilege & JIT Credentials**: Agents get the narrowest authority, data and memory scope needed for the task, for the shortest time, through delegated (not shared) credentials. _At Tier 3: Rule of Two; label-aware retrieval; JIT elevation with approval._ Owner: Platform & Deployer.
3. **CF-8 Policy-as-Code at Gateway**: Every tool call passes through a gateway that evaluates machine-readable policy outside the model (allow, deny or escalate), enforces budgets, and inspects untrusted inputs and tool returns. _At Tier 3: Tool-return inspection; injection detection on all untrusted content._ Owner: Platform & Deployer.
4. **CF-9 Approval Gates & Human Oversight**: Human approval is required for actions in defined scopes (irreversible, external, financial, sensitive data), autonomy expands only on evidence, and oversight quality is measured. _At Tier 3: Risk-targeted HITL with measured oversight indicators; watch mode._ Owner: Deployer.
5. **CF-10 Correlated Logging & Traceability**: Every agent run produces a correlated, tamper-evident trail across model, tools, skills, policy decisions, approvals and egress, exportable by the deployer and retained to legal requirements. _At Tier 3: SOC/SIEM integration; tool-I/O and policy-decision logs._ Owner: Platform & Deployer.
6. **CF-11 Runtime Trajectory Monitoring**: Monitors read reasoning (where available), actions and outputs across the whole trajectory, raise severity-graded alerts, and can pause sessions. _At Tier 3: Near-real-time trajectory monitoring; memory-poisoning defences; online evaluation._ Owner: Lab & Platform.
7. **CF-12 Evaluation & Adversarial Red-Teaming**: The deployed scaffold, tools and permissions are tested before release and on every material change. _At Tier 3: Adaptive, multi-attempt (k-attempt) testing; red teaming; quarterly audits._ Owner: Deployer & Auditor.
8. **CF-13 Agent Incident Response & Containment**: Agents can be stopped, together with their sub-agents, in a way they cannot block. _At Tier 3: Scripted containment actions; incident coding to the 18 categories._ Owner: Deployer.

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

- **Approves (accepts residual risk):** AI Governance Committee
- **Owns:** Financial controller
- **Reporting:** Quarterly to the committee: payments by agent, limit breaches, overrides, supplier changes, fraud attempts.
- **Audit:** Annual internal audit plus quarterly control testing.
- **Who does what:** Board: GC-1.2, GC-2.3; Executive (CRO/CISO/DPO): GC-1.2, GC-3.1; Agent Owner: GC-2.1, GC-3.1, GC-4.1, GC-9.2; AI Governance Committee: GC-2.1, GC-2.3, GC-4.1; Regulator-facing: GC-5.2, GC-9.2; Internal Audit: GC-6.1

## Regulatory hooks

**India**

- CERT-In Directions: report incidents within 6 hours; keep logs 180 days. ([source](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf))
- DPDP Rules: supplier personal data (sole proprietors, contacts). ([source](https://egazette.gov.in/WriteReadData/2025/267647.pdf))
- India AI Governance Guidelines: accountability and audit trails. ([source](https://psa.gov.in/CMS/web/sites/default/files/publication/India%20Al%20Governance%20Guidelines%205%C2%A0Nov%C2%A02025.pdf))

**Global**

- MAS AI risk guidelines (for financial institutions): inventory, materiality, controls. ([source](https://www.mas.gov.sg/news/media-releases/2026/mas-sets-out-supervisory-expectations-on-responsible-ai-adoption-by-financial-institutions))
- HKMA agentic AI paper: velocity limits, kill switch, Know Your Agent. ([source](https://www.hkma.gov.hk/media/eng/doc/key-information/press-release/2026/20261102e3a1.pdf))
- NIST AI RMF GOVERN. ([source](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf))

## Red flags and stop condition

**Red flags**

- Payment split to stay under approval limits
- Bank details changed by email or by an unverified agent
- Agent self-reports success but ledger disagrees
- Rising override or exception rate

**Stop condition:** Freeze agent-initiated payments on any unauthorised payment, bank-detail change without verification, or ledger mismatch; resume after reconciliation.

_Closest reference guide: Procurement / accounts-payable agent (`procurement-ap`)._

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

**This report:** 11/18, Tier 3. Steps, owners and hooks from the reference use case 'Procurement / accounts-payable agent'; the tier is the engine's.

**Score** = sum of the seven factors, 0-18. **Tier cut-offs:** 0-4 Tier 1, 5-8 Tier 2, 9-12 Tier 3, 13-18 Tier 4.

**Minimum tiers** (applied after the score; the higher tier wins):

- Decisions about people, or any DPI connection: at least Tier 3.
- Irreversible actions without per-action approval: at least Tier 3.
- Autonomous action in critical infrastructure, payments with broad discretion, or acting for citizens at scale through DPI: Tier 4.
- Open / ambient agents: at least Tier 3, and Tier 4 with broad discretion or on payments or production.
- Coding agents that change production with broad discretion: at least Tier 3.
- Providers of platform or open / ambient agents used beyond a small internal team: at least Tier 2.

- **Top risks.** Each of the 18 failure categories starts at 0, with Governance & Oversight and Instruction & Goal at +1. Points are added by triggers (autonomy, each tool or action, personal data, external agents, DPI, web or APIs, third-party model), by the agent type (e.g. open / ambient adds weaponisation, containment, deception) and by the role (provider adds capability, honest reporting and governance; deployer adds human oversight and outcome). The six highest are shown.
- **Governance controls (GC).** A control is eligible when your tier reaches its minimum tier; some depend instead on a condition (vendor use, personal data, DPI, EU high-risk use, people affected), and agent-type and role controls are always added. The must-have list (5 / 7 / 8 / 9 steps for Tiers 1-4) starts with GC-2.1, GC-2.3 and GC-5.2 (plus GC-6.3 at Tier 4), then two agent-type and two role controls, then controls for each tool, action or connection, then the eligible controls that overlap most with the top risks. The rest are listed as also applying.
- **Technical controls (CF).** The CF families linked to the selected GC steps, plus CF-1 and CF-10 always, CF-9 and CF-11 when the agent acts on its own or at Tier 3+, CF-3 and CF-8 for write, production, money or people actions, CF-4 to CF-7 for code, CF-6 for web or DPI, CF-2 for external agents or DPI, CF-12 and CF-13 at Tier 3+, and the agent-type and role sets.
- **TRUSTABLE highlights.** Each selected GC step adds 1 to the TRUSTABLE elements of its family. Context adds more (e.g. provider role raises Transparent, autonomy raises Enforceable & Intervenable). The five highest are shown in TRUSTABLE order.
- **Reference use cases.** With a curated guide selected, its steps, owners and hooks are used; the tier still comes from the engine and the report warns if they differ.


---
**Policy notice: informational guidance utility.** Informational guidance only. Not legal advice, compliance evidence, certification or an attestation of conformity with any law, standard or NASSCOM guidance. Information entered is not stored or retained by this utility; users remain responsible for their own compliance decisions.

_Generated by agentic_governance 0.3.0 (deterministic rules engine; data sha256 88c540244b99)._
