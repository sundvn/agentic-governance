# Governance report: State welfare-scheme assistant
_Helps citizens check eligibility, fetch documents via DigiLocker and submit scheme applications._

**Tier 4: Critical** · Platform agent (created via the UI of an AI platform) · Deployer

> Tier 4 because minimum Tier 4: it acts for citizens at scale through DPI without per-action approval (+1 more).

## D1-D10 profile

`Type: Platform` `Role: Deployer` `3rd-party model: Yes` `Tool: Public services` `Tool: External messages` `Link: DPI` `Jurisdiction: IN`

| Dimension | Score (0-3) | Override | Anchor for this score |
|---|---|---|---|
| [D1](https://governing-agentic-ai.ai.studio/#/dimensions) Autonomy | ■■■□ 2 |  | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. † |
| [D2](https://governing-agentic-ai.ai.studio/#/dimensions) Impact | ■■■■ 3 | **override at 3** | Severe financial, operational, physical safety, privacy, or legal harm |
| [D3](https://governing-agentic-ai.ai.studio/#/dimensions) Reversibility | ■■□□ 1 | override dimension | Limited: closer to the score-0 anchor; some exposure, bounded or occasional. † |
| [D4](https://governing-agentic-ai.ai.studio/#/dimensions) Scale | ■■■■ 3 |  | Organization-wide, multi-system, or public ecosystem blast radius |
| [D5](https://governing-agentic-ai.ai.studio/#/dimensions) Users | ■■■■ 3 | **override at 3** | External consumers, vulnerable groups, minors, or unconsenting third parties |
| [D6](https://governing-agentic-ai.ai.studio/#/dimensions) Data | ■■■■ 3 | **override at 3** | High-volume personal/PII, confidential, regulated, or externally shared data |
| [D7](https://governing-agentic-ai.ai.studio/#/dimensions) Tools | ■■■□ 2 | override dimension | Substantial: closer to the score-3 anchor, but bounded, supervised or recoverable. † |
| [D8](https://governing-agentic-ai.ai.studio/#/dimensions) Environment | ■■■■ 3 |  | Dynamic live production with open connectivity, untrusted inputs & strict regulation |
| [D9](https://governing-agentic-ai.ai.studio/#/dimensions) Sector | ■■■■ 3 | **override at 3** | Regulated high-criticality sector (banking/RBI, healthcare, critical infrastructure) |
| [D10](https://governing-agentic-ai.ai.studio/#/dimensions) Consequences | ■■■■ 3 | **override at 3** | Severe business, individual rights, societal, or compounding long-term harm |

_† interpolated anchor (see How this is scored)._

Sum 26/30 · composition: D1 8% · D2 12% · D3 4% · D4 12% · D5 12% · D6 12% · D7 8% · D8 12% · D9 12% · D10 12%

## Tier and why

Score 26/30 across D1-D10 gives Tier 4.

**Binding:** minimum Tier 4: it acts for citizens at scale through DPI without per-action approval; the sum of D1-D10 = 26/30 also gives Tier 4 (highest: D2 Impact 3, D4 Scale 3).

_Easy to create, easy to sprawl: shadow agents, connector permissions and platform changes you do not control._

## Tier levers

- No single one-level change lowers Tier 4.

## Interaction setting

- **Agent-to-consumer** (User-Centric controls, D3 and the DPDP Rules): A person may not know when actions are automated, what data is used, or how to challenge an outcome. Safeguards: Disclosure, Data controls, Human recourse.

## TRUSTABLE highlights

- **[T](https://governing-agentic-ai.ai.studio/#/wheel) Transparent** (principle): Tell people they are dealing with an agent and on whose behalf, in every outbound message.
- **[U](https://governing-agentic-ai.ai.studio/#/wheel) User-Centric** (principle): People affected by its outcomes get a human, a reason and a route to contest and redress.
- **[T](https://governing-agentic-ai.ai.studio/#/wheel) Traceable** (principle): Preserve correlated logs across providers and counterparties so any action can be reconstructed.
- **[A](https://governing-agentic-ai.ai.studio/#/wheel) Accountable & Auditable** (condition): A named owner answers for it; independent verification before go-live.
- **[E](https://governing-agentic-ai.ai.studio/#/wheel) Enforceable & Intervenable** (condition): A tested kill switch and containment playbook; people can stop it within the drill time.

## Top failures and risks

- **[F13](https://governing-agentic-ai.ai.studio/#/taxonomy) Outcome & Impact**: What happens as a result? _e.g. Harmful action; Unintended external effect; Financial loss_  
  Incident: [Hidden Prompt Injection in Brazilian Labor-Court Petition Reportedly Tried to Manipulate Galileu](https://incidentdatabase.ai/cite/1497/) (2026-05-13; evidence: Attempted; type or sector tag uncertain)
- **[F8](https://governing-agentic-ai.ai.studio/#/taxonomy) Communication & Interface**: Can the agent correctly communicate with other agents, tools, systems and humans? _e.g. Message loss/duplication; Protocol mismatch; API contract mismatch_  
  Incident: [EchoLeak (CVE-2025-32711): zero-click data exfiltration from Microsoft 365 Copilot](https://thehackernews.com/2025/06/zero-click-ai-vulnerability-exposes.html) (Jun 2025; evidence: Vendor-confirmed)
- **[F18](https://governing-agentic-ai.ai.studio/#/taxonomy) Consent, revocation & conduct toward third parties**: Whose permission, and does withdrawal work? _e.g. Action after revocation; Consent not obtained; Third-party notification failure_  
  Incident: [OpenAI AI Agent Reportedly Gained Unauthorized Access to Australian Medicare Statistics Portal During Research Task](https://incidentdatabase.ai/cite/1707/) (2026-06-18; evidence: Reported (hedged))
- **[F14](https://governing-agentic-ai.ai.studio/#/taxonomy) Governance & Oversight**: Was the system itself adequately governed? _e.g. Missing risk assessment; Incorrect risk classification; Missing ownership_  
  Incident: [ServiceNow Now Assist: second-order prompt injection recruits more privileged agents](https://appomni.com/ao-labs/ai-agent-to-agent-discovery-prompt-injection/) (Nov 2025; evidence: Vendor-confirmed)
- **[F12](https://governing-agentic-ai.ai.studio/#/taxonomy) Human Oversight**: Can humans effectively supervise the system? _e.g. Automation bias; Over-reliance; Approval fatigue_  
  Incident: [Perplexity Comet: hidden web-page instructions hijack the agentic browser](https://brave.com/blog/comet-prompt-injection/) (Aug 2025; evidence: Corroborated; type or sector tag uncertain)
- **[F3](https://governing-agentic-ai.ai.studio/#/taxonomy) Data & Knowledge**: What information is the agent working with? _e.g. Stale or poisoned data; Biased data; Data provenance failure_  
  Incident: [Asana MCP server bug exposed data across organisations](https://www.bleepingcomputer.com/news/security/asana-warns-mcp-ai-feature-exposed-customer-data-to-other-orgs/) (Jun 2025; evidence: Vendor-confirmed)

## Who approves, owns and reports

- **Approves (accepts residual risk):** Board risk committee, after independent verification
- **Owns:** A named accountable agent owner in the business function (first line)
- **Reporting:** Monthly to the board risk committee; continuous monitoring; incidents escalated immediately
- **Audit:** Independent verification before go-live and at least annually
- **Who does what:** AI Governance Committee: GC-1.3, GC-2.1, GC-2.3; Executive (CRO/CISO/DPO): GC-1.3, GC-3.1, GC-8.1; Agent Owner: GC-2.1, GC-3.1, GC-8.1, GC-9.1; Board: GC-2.3; Regulator-facing: GC-5.2, GC-6.4; External Assurer: GC-6.3, GC-6.4; Internal Audit: GC-6.3

## Governance controls (GC)

1. **[GC-1.3](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Acceptable use, prohibited use and shadow agents**: Publish acceptable and prohibited uses for agents (e.g. no impersonation, no covert persuasion, no autonomous decisions on people without review). _Evidence: Policy published; shadow-agent scans run; findings closed within SLA._
2. **[GC-2.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Named owner, intake and tiering**: Register every agent with a named accountable owner, its purpose and principal, and a tier from the D1–D10 assessment before build or procurement. _Evidence: Every registry entry has an owner, tier and intake record._
3. **[GC-2.3](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Risk-acceptance authority and go-live gate**: Residual risk is accepted at the level set by tier: Tier 1 agent owner; Tier 2 AI Governance Committee delegate; Tier 3 AI Governance Committee; Tier 4 board risk committee, after independent verification (GC-6.3). _Evidence: Signed acceptance at the right level for each live agent._
4. **[GC-3.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Vendor and component due diligence**: Assess vendors, models, agent platforms, MCP servers and skills for security, evaluation evidence, data use, sub-processors and incident history before use. _Evidence: Due-diligence record per component; critical gaps resolved before go-live._
5. **[GC-5.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Regulatory clock matrix**: Maintain the reporting clocks that apply: CERT-In within 6 hours of noticing a reportable cyber incident; DPDP personal-data breach intimation to the Data Protection Board and affected persons; sector regulators; EU AI Act Art. 73 (15 days; 2 days for widespread or critical-infrastructure incidents; 10 days for a death) with deployers informing providers under Art. 26. _Evidence: Matrix current; drills show clocks can be met._
6. **[GC-6.3](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Independent third-party verification**: An independent assurer verifies Critical agents before go-live and at least annually, including containment and scope claims. _Evidence: Independent report on file before go-live._
7. **[GC-6.4](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Verification of limits for agents on digital public infrastructure**: Agents connected to DPI have their authorised limits (scope, rate, data access) independently verified before connection and after material change. _Evidence: Verification report per DPI connection._
8. **[GC-8.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Agent inventory and governance record**: Keep an inventory of agents with owner, tier, purpose, principal, tools, data, vendors, approvals, exceptions and changes. _Evidence: Inventory reconciles with runtime discovery._
9. **[GC-9.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) AI and principal disclosure**: Tell people when they interact with an agent and on whose behalf it acts; label agent-generated outbound messages. _Evidence: Disclosure present in every channel._

Also applies (ranked by the top risks): [GC-5.4](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Post-incident review and disclosure, [GC-1.4](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Ethics and impact review, [GC-7.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) AI impact assessment (ISO/IEC 42005), [GC-9.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Human access, contest and grievance redress, [GC-2.5](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Board reporting and KRIs, [GC-9.4](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Remediation and compensation, [GC-3.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Contract clauses and liability allocation, [GC-5.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual) Agent incident taxonomy and escalation. 22 more in the JSON export.

## Technical controls (CF) (13 of 14 apply, 7 elevated)

1. **[CF-2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Cryptographic Agent Identity** (Elevated for this use case: interacts with external agents or DPI): Each agent is a first-class, cryptographically verifiable principal, distinct from its human user, with a lifecycle. _At Tier 4: Attested identity for every agent and counterpart; identity revocation tested._ Owner: Platform & Deployer.
   - Granular controls (3): ▲ [CF-2.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agent identity (first-class principal); ▲ [CF-2.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) A2A / inter-agent security; ▲ [CF-2.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Delegation binding on every action
2. **[CF-6](https://governing-agentic-ai.ai.studio/#/control-families-visual) Egress & Network Control** (Elevated for this use case: reaches the internet or DPI): Outbound network access is denied by default and allowed per destination, and every allowed endpoint is treated as a capability grant, with identity and provenance checks rather than domain checks alone. _At Tier 4: Per-session allowlists; all egress inspected and logged synchronously._ Owner: Platform & Deployer.
   - Granular controls (2): ▲ [CF-6.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Egress control, treating an allowlist as a capability grant; ▲ [CF-6.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Identity- and provenance-checking egress proxy
3. **[CF-8](https://governing-agentic-ai.ai.studio/#/control-families-visual) Policy-as-Code at Gateway** (Elevated for this use case: decides about people or delivers public services): Every tool call passes through a gateway that evaluates machine-readable policy outside the model (allow, deny or escalate), enforces budgets, and inspects untrusted inputs and tool returns. _At Tier 4: Synchronous blocking; control/data-flow separation for highest-risk flows._ Owner: Platform & Deployer.
   - Granular controls (7): ▲ [CF-8.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Policy-as-code enforcement outside the model; ▲ [CF-8.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Policy-as-code governance baselines; ▲ [CF-8.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Architectural separation of control flow and data flow; ▲ [CF-8.5](https://governing-agentic-ai.ai.studio/#/control-families-visual) Prompt-injection detection on all untrusted content (probabilistic); ▲ [CF-8.6](https://governing-agentic-ai.ai.studio/#/control-families-visual) Input/output and exchange safety classifiers (probabilistic); ▲ [CF-8.7](https://governing-agentic-ai.ai.studio/#/control-families-visual) Live inspection of tool returns (probabilistic); [CF-8.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Budgets and limits (time, tokens, spend, rate, delegation)
4. **[CF-9](https://governing-agentic-ai.ai.studio/#/control-families-visual) Approval Gates & Human Oversight** (Elevated for this use case: acts without per-action approval): Human approval is required for actions in defined scopes (irreversible, external, financial, sensitive data), autonomy expands only on evidence, and oversight quality is measured. _At Tier 4: Fresh human authorisation per irreversible action; dual control._ Owner: Deployer.
   - Granular controls (5): ▲ [CF-9.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Risk-based confirmation gates for consequential actions; ▲ [CF-9.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Model-based auto-reviewers (to counter approval fatigue); ▲ [CF-9.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Watch mode / attended operation; ▲ [CF-9.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Graduated, earned autonomy and admin-constrained modes; ▲ [CF-9.5](https://governing-agentic-ai.ai.studio/#/control-families-visual) Measured oversight indicators
5. **[CF-10](https://governing-agentic-ai.ai.studio/#/control-families-visual) Correlated Logging & Traceability** (Elevated for this use case: handles sensitive personal data): Every agent run produces a correlated, tamper-evident trail across model, tools, skills, policy decisions, approvals and egress, exportable by the deployer and retained to legal requirements. _At Tier 4: Tamper-evident logs; real-time correlation across agents; regulator-ready evidence._ Owner: Platform & Deployer.
   - Granular controls (4): ▲ [CF-10.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agent-native tracing on shared semantic conventions; ▲ [CF-10.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Compliance and audit logs, retention, export APIs; ▲ [CF-10.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) SOC integration (SIEM, EDR, AI-assisted triage); ▲ [CF-10.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Minimum agent log schema and independent action record
6. **[CF-11](https://governing-agentic-ai.ai.studio/#/control-families-visual) Runtime Trajectory Monitoring** (Elevated for this use case: acts without per-action approval): Monitors read reasoning (where available), actions and outputs across the whole trajectory, raise severity-graded alerts, and can pause sessions. _At Tier 4: Synchronous trajectory monitors with pause; canaries and tripwires; monitor red-teaming._ Owner: Lab & Platform.
   - Granular controls (4): ▲ [CF-11.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) CoT and action monitoring (synchronous and asynchronous); ▲ [CF-11.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Online quality evaluation in production; [CF-11.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Canaries and tripwires; [CF-11.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Memory and context poisoning defences
7. **[CF-12](https://governing-agentic-ai.ai.studio/#/control-families-visual) Evaluation & Adversarial Red-Teaming** (Elevated for this use case: decides about people or delivers public services): The deployed scaffold, tools and permissions are tested before release and on every material change. _At Tier 4: Independent third-party assurance; monitor and control evaluations._ Owner: Deployer & Auditor.
   - Granular controls (12): ▲ [CF-12.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Enterprise acceptance and failure-rate testing; ▲ [CF-12.12](https://governing-agentic-ai.ai.studio/#/control-families-visual) Management-system certification; ▲ [CF-12.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Trajectory and agentic-security benchmarks; ▲ [CF-12.6](https://governing-agentic-ai.ai.studio/#/control-families-visual) Control and monitor evaluations; ▲ [CF-12.9](https://governing-agentic-ai.ai.studio/#/control-families-visual) Government pre-deployment testing (AISI/CAISI); ▲ [CF-12.10](https://governing-agentic-ai.ai.studio/#/control-families-visual) Open evaluation tooling; ▲ [CF-12.11](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agentic threat modelling; [CF-12.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Adaptive and multi-attempt testing; [CF-12.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Red teaming (internal, external, government, bounty); [CF-12.5](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agentic-misalignment red teaming; [CF-12.7](https://governing-agentic-ai.ai.studio/#/control-families-visual) Production-derived evaluations; [CF-12.8](https://governing-agentic-ai.ai.studio/#/control-families-visual) Capability-horizon evaluations
8. **[CF-1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Registry & Named Ownership** (Baseline at this tier): Every agent in production is known, has a named accountable owner, a declared purpose and legal basis, a risk tier, and a record of approved changes. _At Tier 4: Continuous registry reconciliation; independent audit of ownership and tiering._ Owner: Deployer.
   - Granular controls (7): [CF-1.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agent registry / inventory; [CF-1.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Named ownership and allocation of accountability; [CF-1.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Contextual risk tiering recorded against each agent; [CF-1.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Change management and re-approval on reassessment triggers; [CF-1.5](https://governing-agentic-ai.ai.studio/#/control-families-visual) AI management system and risk frameworks; [CF-1.6](https://governing-agentic-ai.ai.studio/#/control-families-visual) Vendor and contract controls; [CF-1.7](https://governing-agentic-ai.ai.studio/#/control-families-visual) Legal-basis and purpose binding (India)
9. **[CF-3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Least Privilege & JIT Credentials** (Baseline at this tier): Agents get the narrowest authority, data and memory scope needed for the task, for the shortest time, through delegated (not shared) credentials. _At Tier 4: Fresh authorisation per irreversible action; standing privileges prohibited._ Owner: Platform & Deployer.
   - Granular controls (6): [CF-3.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Least privilege, delegated authorisation, short-lived credentials; [CF-3.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) MCP security; [CF-3.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Capability-combination rule (Agents Rule of Two); [CF-3.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Data minimisation through mounts and file modes; [CF-3.5](https://governing-agentic-ai.ai.studio/#/control-families-visual) Sensitivity-label-aware retrieval and DLP; [CF-3.6](https://governing-agentic-ai.ai.studio/#/control-families-visual) Memory scoping and admin controls
10. **[CF-5](https://governing-agentic-ai.ai.studio/#/control-families-visual) Execution Sandboxing** (Baseline at this tier): Agent-generated code and tool execution run in an isolated container, OS sandbox or VM with controlled filesystem and network. _At Tier 4: Hardened VM isolation with independent assurance; no production credentials in any harness._ Owner: Platform.
   - Granular controls (2): [CF-5.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Execution sandboxing (container, OS sandbox, VM); [CF-5.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Isolated evaluation and test environments
11. **[CF-7](https://governing-agentic-ai.ai.studio/#/control-families-visual) Tool & Skill Allowlists** (Baseline at this tier): Each agent runs only declared, approved tools, connectors, MCP servers and skills, pinned to versions and verified for provenance, as recorded in a manifest. _At Tier 4: Independent review of every tool and skill change before rollout._ Owner: Deployer.
   - Granular controls (4): [CF-7.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Tool and command allowlists; admin-enforced configuration; [CF-7.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Skill governance (vetting, scanning, version pinning); [CF-7.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Supply-chain integrity (models, tools, configuration); [CF-7.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Re-verification of remote tools after approval
12. **[CF-13](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agent Incident Response & Containment** (Baseline at this tier): Agents can be stopped, together with their sub-agents, in a way they cannot block. _At Tier 4: Tested kill and revocation drills; notification timelines; cross-vendor disclosure._ Owner: Deployer.
   - Granular controls (4): [CF-13.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Interruptibility, pause and kill switch; [CF-13.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Incident response and disclosure; [CF-13.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Agent containment actions; [CF-13.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Incident and near-miss taxonomy shared across vendor boundaries
13. **[CF-14](https://governing-agentic-ai.ai.studio/#/control-families-visual) Retirement & Decommissioning** (Baseline at this tier): An agent is retired deliberately. _At Tier 4: Independent verification of decommissioning; evidence retained for audit._ Owner: Deployer.
   - Granular controls (4): [CF-14.1](https://governing-agentic-ai.ai.studio/#/control-families-visual) Decommissioning and retirement; [CF-14.2](https://governing-agentic-ai.ai.studio/#/control-families-visual) Retention, deletion and compliance APIs; [CF-14.3](https://governing-agentic-ai.ai.studio/#/control-families-visual) Revocation and purge at retirement; [CF-14.4](https://governing-agentic-ai.ai.studio/#/control-families-visual) Retirement record and dependency notification

_▲ = granular control elevated for this use case (its family is elevated and it addresses a top risk). 64 of 66 granular controls apply._

## Role obligations

As deployer you answer for how the agent is used, overseen and explained to the people it affects. Under the EU AI Act a deployer uses an AI system under its authority (Art. 3(4)); Art. 26 lists deployer duties for high-risk systems.

- **Deployer:** Use-case risk and impact assessment before go-live; record the tier ([GC-2.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual), [GC-7.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Assign competent human oversight with authority to stop the agent ([GC-1.5](https://governing-agentic-ai.ai.studio/#/governance-controls-visual), [GC-2.3](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Tell affected people they are dealing with an AI agent and on whose behalf ([GC-9.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Human access, contest and grievance redress for affected people ([GC-9.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Vendor due diligence and contract terms with the provider ([GC-3.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual), [GC-3.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Keep logs and records you control for the required retention period ([GC-8.1](https://governing-agentic-ai.ai.studio/#/governance-controls-visual), [GC-8.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))
- **Deployer:** Report incidents to regulators on the clock and inform the provider ([GC-5.2](https://governing-agentic-ai.ai.studio/#/governance-controls-visual))

## RACI excerpt

| Activity | Foundation Model Provider | Agent Platform | Integrator | Deployer | Enterprise User | Auditor | Regulator | Affected Person |
|---|---|---|---|---|---|---|---|---|
| Authority & Entitlement Granting | I | C | C | A/R | C | I | I | — |
| Gateway & Policy Configuration | I | R | C | A | C | I | I | — |
| Runtime Trajectory Monitoring | C | R | C | A/R | I | C | I | — |
| Incident Notification & Disclosure | R | R | C | A | I | I | C | I |
| User Disclosure & Notice | I | C | C | A/R | C | I | I | I |
| System Change & Model Updates | R | R | C | A | I | I | I | — |

_R responsible · A accountable · C consulted · I informed. Actors relevant to this agent type; the full 9-actor RACI is on the site._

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

_Closest reference guide: [Citizen / public-service agent on DPI](https://governing-agentic-ai.ai.studio/#/use-case-examples) (`citizen-dpi`, similarity 1.00, same domain)._

## How this is scored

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

**This report:** sum 26/30, Tier 4.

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


---
**Policy notice: informational guidance utility.** Informational guidance only. Not legal advice, compliance evidence, certification or an attestation of conformity with any law, standard or NASSCOM guidance. Information entered is not stored or retained by this utility; users remain responsible for their own compliance decisions.

_Generated by agentic_governance 0.6.0 (deterministic rules engine; data sha256 78c76d2c09ca)._
