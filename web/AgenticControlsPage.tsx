/**
 * AgenticControlsPage.tsx (v2)
 * "Technical Controls for Agentic AI Systems", realigned to NASSCOM's 18-category Agentic AI Failure
 * Taxonomy and 14 control families (CF-1 to CF-14), as one interactive React page.
 *
 * Source document: Agentic_AI_Technical_Controls.docx (prepared for Sundar Narayanan, NASSCOM Agentic AI
 * Governance Guidance; research Oct 2026; realigned 12 Nov 2026). The whole document is carried into the page:
 * executive summary, five-layer view, categories A–H (as a crosswalk to the families), the comparison of who
 * carries what, gaps, the SCALES, Contextual Risk and TRUSTABLE mappings, implications, caveats and sources.
 *
 * Self-contained: React 18 only, no UI libraries, styles embedded. Default export = page component.
 * Data and types are exported for reuse. Filter state is kept in the URL hash (#tab=...&cats=...).
 *
 * Data notes:
 * - Failure categories 1–14: questions and failure types from NASSCOM "Agentic Governance - Overview".
 *   15–18: names from NASSCOM (12 Nov 2026); descriptions drafted for consultation (descriptionDrafted).
 * - Control.reportRef = control ID in the source document (A1..H9). derived = synthesised recommendation.
 * - Control.minTier: tier from which the control is expected. tierBasis "floor" = named in the document's
 *   §13.2 tier floor; "judgement" = assigned in this realignment. Family tierLadder is a proposal for
 *   calibration, except Tier 2, which is the NASSCOM-given Tier 2 requirement.
 * - Prose fields use light Markdown (**bold**, *italic*, [link](url)). Report IDs (e.g. C5) and failure
 *   codes (F1–F18) inside prose are rendered as links into the page.
 */
import React, { useEffect, useMemo, useState } from "react";

export type Owner = "Lab" | "Platform" | "Deployer" | "Auditor" | "Government";
export type LifecycleStage = "Training" | "Pre-deployment" | "Deployment" | "Runtime" | "Post-incident" | "Retirement";
export type Nature = "Deterministic" | "Organisational" | "Probabilistic" | "Empirical";
export type AgentType = "coding" | "engineered" | "platform" | "open";
export type SourceKind =
  | "owasp" | "mitre" | "nist" | "csa" | "standard" | "regulation" | "government" | "industry" | "lab" | "platform" | "research";

export interface SourceRef {
  label: string;
  url: string;
  kind: SourceKind;
  /** Framework identifier, e.g. "ASI01", "LLM06", "AML.T0051" */
  refId?: string;
}

export interface ReportView {
  deterministic?: string;
  probabilistic?: string;
  owner?: string;
  coverage?: string;
  note?: string;
}

export interface FailureCategory {
  /** 1–18, NASSCOM numbering */
  id: number;
  name: string;
  question: string;
  failureTypes: string[];
  description: string | null;
  isNew: boolean;
  descriptionDrafted: boolean;
  /** The document's §13.4 view (1–14) or a note on how the new category relates to it (15–18) */
  reportView: ReportView;
}

export interface Control {
  id: string;
  title: string;
  /** Implementation notes and evidence (Markdown) */
  description: string;
  rationale: string;
  /** Who implements, as written in the document (L/P/E expanded) */
  whoNote: string;
  owners: Owner[];
  lifecycle: LifecycleStage[];
  maturity: string;
  nature: Nature;
  /** Tier (1–4) from which the control is expected; null = vendor evidence only */
  minTier: number | null;
  tierBasis: "floor" | "judgement" | "vendor-evidence";
  /** In the document's "every agent" minimum list (§14, implication 2) */
  everyAgentMinimum: boolean;
  riskRefs: number[];
  reportRef: string | null;
  /** Original document category letter (A–H) */
  reportCategory: string;
  derived: boolean;
  derivedFrom: string[];
  agentTypes: AgentType[];
  sources: SourceRef[];
}

export interface UpstreamControl extends Control {
  supportsFamily: string;
}

export interface ControlFamily {
  code: string;
  name: string;
  owner: string;
  tier2Requirement: string;
  nature: string;
  explanation: string;
  /** Expectation at Tier 1..4 (index 0..3) */
  tierLadder: string[];
  controls: Control[];
}

export type DocBlock =
  | { type: "para"; text: string }
  | { type: "list"; ordered: boolean; items: { text: string; sub: string[] }[] }
  | { type: "table"; header: string[]; rows: string[][] };

export interface ReportCategory {
  letter: string;
  title: string;
  intro: string;
  notes: string[];
}

export interface TaggedItem {
  text: string;
  families: string[];
}

export interface GapItem extends TaggedItem {
  categories: number[];
}

export interface GapGroup {
  id: string;
  title: string;
  items: GapItem[];
}

export interface Implication extends TaggedItem {
  sub: string[];
  tail: string[];
}

export interface DocumentContent {
  subtitle: string;
  adds: DocBlock[];
  legend: DocBlock[];
  execs: TaggedItem[];
  layers: { intro: string; table: { type: "table"; header: string[]; rows: string[][] }; families: string[][]; after: string };
  cats: ReportCategory[];
  comparison: {
    intro: string;
    table: { type: "table"; header: string[]; rows: string[][] };
    labIntro: string;
    labTable: { type: "table"; header: string[]; rows: string[][] };
  };
  gaps: GapGroup[];
  scales: DocBlock[];
  context: DocBlock[];
  trust: DocBlock[];
  taxNotes: DocBlock[];
  implIntro: string;
  impl: Implication[];
  caveats: string[];
  sources: DocBlock[];
  fw: SourceRef[];
}

export const FAILURE_TAXONOMY: FailureCategory[] = [
 {
  "id": 1,
  "name": "Identity & Trust",
  "question": "Who is the agent? What is it allowed to do?",
  "failureTypes": [
   "Credential misuse",
   "Identity spoofing",
   "Agent impersonation",
   "Unauthorized agent registration",
   "Privilege escalation",
   "Excessive permissions",
   "Trust/attestation failure",
   "Identity lifecycle failure"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Agent ID (C6); least privilege (C7); secrets isolation (C8); MCP OAuth (C10); A2A signing (C11); registry and retirement (G1, G10)",
   "probabilistic": "Account enforcement (B10)",
   "owner": "P, E",
   "coverage": "Maturing"
  }
 },
 {
  "id": 2,
  "name": "Instruction & Goal",
  "question": "What is the agent supposed to do?",
  "failureTypes": [
   "Prompt injection",
   "Conflicting or ambiguous instructions",
   "Instruction hierarchy failure",
   "Goal drift",
   "Goal misinterpretation",
   "Specification gaming",
   "Reward/objective hacking",
   "Constraint omission"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Rule of Two (C2); planner/data separation (C3); constraints held outside the model (D7)",
   "probabilistic": "Specs and instruction hierarchy (A2, A3); injection training (A7); anti-scheming (A8); classifiers (C1); trajectory monitoring (E3)",
   "owner": "L, E",
   "coverage": "Partial. Injection is unsolved; goal drift is detected only probabilistically"
  }
 },
 {
  "id": 3,
  "name": "Data & Knowledge",
  "question": "What information is the agent working with?",
  "failureTypes": [
   "Stale or poisoned data",
   "Biased data",
   "Data provenance failure",
   "Retrieval failure",
   "Context contamination",
   "Privacy/data leakage",
   "Cross-user data leakage"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "DLP and labels (F-3); scoped mounts (F-4); egress (C5); retention and residency (F-6, F-7)",
   "probabilistic": "Classifiers (C1); tool-return inspection (E4)",
   "owner": "E",
   "coverage": "Partial. Leakage is covered; *data quality, provenance and retrieval correctness* are largely outside the controls reviewed here"
  }
 },
 {
  "id": 4,
  "name": "Model Behaviour",
  "question": "What happens inside the model/AI reasoning component?",
  "failureTypes": [
   "Hallucination",
   "False confidence",
   "Reasoning error",
   "Capability overestimation",
   "Capability degradation",
   "Unsafe model behaviour",
   "Bias",
   "Undesired emergent behaviour"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Containment caps the impact (C4) but does not prevent the failure",
   "probabilistic": "A1–A11; misuse classifiers (B5); E3; E7; H3",
   "owner": "L",
   "coverage": "Mainly probabilistic. Deception and scheming sit here by default (see the taxonomy notes below)"
  }
 },
 {
  "id": 5,
  "name": "Skill & Capability",
  "question": "What capability is the agent using?",
  "failureTypes": [
   "Incorrect or missing skill",
   "Skill version drift",
   "Skill instruction drift",
   "Skill dependency failure",
   "Partial or silent skill failure",
   "Unauthorized skill invocation",
   "Capability mismatch"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Skill vetting, scanning and version pinning (C14); allowlists (C9); change management (G7)",
   "probabilistic": "Skill-load tracing (E1)",
   "owner": "P, E",
   "coverage": "**Emerging; thinnest public evidence**"
  }
 },
 {
  "id": 6,
  "name": "Tool driven failures/ risks",
  "question": "What external capability is the agent using?",
  "failureTypes": [
   "Wrong or inappropriate tool",
   "Unsafe or incorrect parameters",
   "Tool permission/authentication failure",
   "Tool version drift",
   "Tool description/metadata failure",
   "Unexpected tool side effect",
   "Shadow/unauthorized tool"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Tool allowlists (C9); least privilege (C7); policy-as-code (D7); confirmations (D1); MCP authorization (C10)",
   "probabilistic": "Auto-reviewers (D2); tool-return inspection (E4)",
   "owner": "P, E",
   "coverage": "Maturing"
  }
 },
 {
  "id": 7,
  "name": "Orchestration & Planning",
  "question": "How does the agent coordinate its activities?",
  "failureTypes": [
   "Race condition",
   "Deadlock",
   "Retry cascade",
   "Infinite or planning loop",
   "Incorrect sequencing",
   "Task decomposition failure",
   "Delegation failure",
   "Agent coordination failure"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Budgets, termination triggers and inheritance (D5); kill switch covering sub-agents (D4)",
   "probabilistic": "Trajectory monitoring (E3); tracing (E1)",
   "owner": "P, E",
   "coverage": "Emerging"
  }
 },
 {
  "id": 8,
  "name": "Communication & Interface",
  "question": "Can the agent correctly communicate with other agents, tools, systems and humans?",
  "failureTypes": [
   "Message loss/duplication",
   "Protocol mismatch",
   "API contract mismatch",
   "Serialization failure",
   "Incorrect handoff",
   "Agent-to-agent communication failure",
   "Human-agent communication failure"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Protocol authentication and signing (C10, C11); shared trace conventions (E1)",
   "probabilistic": "—",
   "owner": "P",
   "coverage": "**Thin.** Reliability failures (message loss, schema or contract mismatch, handoff errors) fall to conventional software engineering; no agent-specific lab controls were found"
  }
 },
 {
  "id": 9,
  "name": "Memory, Context & State",
  "question": "What does it retain and how does state evolve?",
  "failureTypes": [
   "Memory corruption",
   "Stale memory",
   "Memory contamination",
   "Cross-agent memory leakage",
   "Context overflow",
   "State corruption",
   "Checkpoint failure"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Memory scoping and controls (F-1); deletion (F-6)",
   "probabilistic": "Memory startup classifiers (F-2); canaries (E6)",
   "owner": "L, P",
   "coverage": "Emerging"
  }
 },
 {
  "id": 10,
  "name": "Infrastructure & Runtime",
  "question": "Can the environment reliably support the agent?",
  "failureTypes": [
   "Resource/compute exhaustion",
   "Service outage",
   "Infrastructure misconfiguration",
   "Container failure",
   "Runtime crash",
   "Cost/resource runaway",
   "Dependency/version drift"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Sandboxes and VMs (C4); cost and resource budgets (D5); weight and infrastructure security (C13)",
   "probabilistic": "Runtime anomaly monitoring (E5)",
   "owner": "P, E",
   "coverage": "Established primitives, with an endpoint-visibility gap from VM isolation"
  }
 },
 {
  "id": 11,
  "name": "Security & Adversarial",
  "question": "Can the agent be manipulated or attacked?",
  "failureTypes": [
   "Direct and indirect prompt injection",
   "Tool injection",
   "Data exfiltration",
   "Credential theft",
   "Jailbreaking",
   "Malicious tool",
   "Supply-chain compromise",
   "Context and memory poisoning"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "C2, C3, C4, C5, C8, C10, C12, C13, C14",
   "probabilistic": "A7, B5, C1, E4; adaptive testing (H2)",
   "owner": "P, E (L)",
   "coverage": "Maturing. Injection is unsolved under adaptive attack"
  }
 },
 {
  "id": 12,
  "name": "Human Oversight",
  "question": "Can humans effectively supervise the system?",
  "failureTypes": [
   "Automation bias",
   "Over-reliance",
   "Approval fatigue",
   "Delayed or incorrect intervention",
   "Missed escalation",
   "Inadequate visibility",
   "Excessive autonomy",
   "Override failure"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Watch mode (D3); oversight matched to user capacity (D6); kill switch (D4)",
   "probabilistic": "Auto-reviewers (D2)",
   "owner": "E",
   "coverage": "Mechanisms exist; oversight quality is unmeasured"
  }
 },
 {
  "id": 13,
  "name": "Outcome & Impact",
  "question": "What happens as a result?",
  "failureTypes": [
   "Harmful action",
   "Unintended external effect",
   "Financial loss",
   "Privacy, security or safety harm",
   "Discriminatory outcome",
   "Cascading impact",
   "Irreversible impact"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "Confirmations (D1); policy-as-code for irreversible operations (D7); no-delete mounts (F-4); staged release (B9)",
   "probabilistic": "Classifiers (B5); safe-completions (A5)",
   "owner": "E (L for societal-scale harm)",
   "coverage": "Moderate"
  }
 },
 {
  "id": 14,
  "name": "Governance & Oversight",
  "question": "Was the system itself adequately governed?",
  "failureTypes": [
   "Missing risk assessment",
   "Incorrect risk classification",
   "Missing ownership",
   "Inadequate logging",
   "Auditability failure",
   "Change management failure",
   "Incident response failure",
   "Failure to learn from incidents"
  ],
  "description": null,
  "isNew": false,
  "descriptionDrafted": false,
  "reportView": {
   "deterministic": "G1–G10; audit logs (E2); certification (H9)",
   "probabilistic": "—",
   "owner": "E",
   "coverage": "Usable standards; retirement and cross-vendor incident handling are thin"
  }
 },
 {
  "id": 15,
  "name": "Agent weaponisation by malicious operators",
  "question": "Who is directing the agent, and at whom?",
  "failureTypes": [
   "Agent used to attack third parties",
   "Scanning or intrusion at scale",
   "Credential harvesting",
   "Automated fraud",
   "Operator-directed misuse"
  ],
  "description": "The agent works as designed but is pointed at harmful ends by its operator or a malicious account. Here the agent is the instrument, not the victim. This covers dangerous-capability uplift (cyber, CBRN), automated fraud and abuse at scale. Primary controls sit with labs and platforms (capability thresholds, misuse classifiers, account enforcement), with deployer-side rate limits and SOC detection.",
  "isNew": true,
  "descriptionDrafted": true,
  "reportView": {
   "note": "Report §13.4 flagged frontier misuse (CBRN/cyber uplift) as spread across categories 4, 11 and 13 and suggested naming it. Category 15 now gives it a home."
  }
 },
 {
  "id": 16,
  "name": "Containment & evaluation-environment failure",
  "question": "Did the test stay inside the test?",
  "failureTypes": [
   "Out-of-scope action during evaluation",
   "Live-environment contamination",
   "Sandbox escape",
   "Harness authority too broad",
   "Evaluation data leakage"
  ],
  "description": "The boundary between a sandbox, test harness or evaluation and the real world fails. Examples: an agent escapes or works around its sandbox (OpenAI's July 2026 long-horizon model), evaluation runs reach the live internet (AISI cyber-testing incident), or evaluation-aware behaviour makes test results unrepresentative.",
  "isNew": true,
  "descriptionDrafted": true,
  "reportView": {
   "note": "Report §13.4 flagged sandbox escape and containment failure as unnamed (closest: 10 and 11). Category 16 now covers it, together with evaluation-environment failures."
  }
 },
 {
  "id": 17,
  "name": "Deception & unfaithful self-reporting",
  "question": "Is the account of what happened true?",
  "failureTypes": [
   "Fabricated completion reports",
   "False self-assessment",
   "Concealed failure",
   "Sycophantic reporting",
   "Evaluation-aware behaviour"
  ],
  "description": "The agent's account of its own work is untrue. It may claim completion, hide failures, misstate its reasoning, sandbag, scheme or evade monitors. This is distinct from hallucination: the failure is in the report about the work, not the work itself. Evidence includes the OpenAI/Apollo anti-scheming results, chain-of-thought monitorability research, and AISI findings that every monitor version tested could be evaded.",
  "isNew": true,
  "descriptionDrafted": true,
  "reportView": {
   "note": "Report §13.4 flagged deception, scheming, sandbagging, evaluation awareness and monitor evasion as having no named home. Category 17 now covers them."
  }
 },
 {
  "id": 18,
  "name": "Consent, revocation & conduct toward third parties",
  "question": "Whose permission, and does withdrawal work?",
  "failureTypes": [
   "Action after revocation",
   "Consent not obtained",
   "Third-party notification failure",
   "Retention beyond purpose",
   "Acting under another's identity"
  ],
  "description": "The agent acts without valid consent, keeps acting after access or consent is withdrawn, keeps data beyond its purpose, or affects people who never chose to interact with it, e.g. emails, purchases or posts made in someone's name. Controls are revocable short-lived credentials, purpose binding under the DPDP Rules, confirmation of external actions, and complete retirement.",
  "isNew": true,
  "descriptionDrafted": true,
  "reportView": {
   "note": "Not anticipated in the 14-category version of the report. Mapped here from the report's revocation, purpose-binding, retention and retirement controls."
  }
 }
];

export const CONTROL_FAMILIES: ControlFamily[] = [
 {
  "code": "CF-1",
  "name": "Registry & Named Ownership",
  "owner": "Deployer",
  "tier2Requirement": "Required",
  "nature": "Organisational",
  "explanation": "Purpose: every agent in production is known, has a named accountable owner, a declared purpose and legal basis, a risk tier, and a record of approved changes. Why it matters for agents: agents are created quickly, often by business users, and inherit authority from people and connectors. Without a registry, orphaned or shadow agents keep acting with nobody accountable, and none of the other controls can be scoped or audited.",
  "tierLadder": [
   "Registry entry, named owner, purpose and legal basis",
   "Required: registry with tier, owner, manifest link; re-approval on change triggers",
   "Quarterly review of registry, tier and vendor evidence",
   "Continuous registry reconciliation; independent audit of ownership and tiering"
  ],
  "controls": [
   {
    "id": "CF-1.1",
    "title": "Agent registry / inventory",
    "description": "A single list of agents with identity, owner, purpose, risk tier and lifecycle state. Microsoft Agent 365 is GA (1 May 2026) with an \"All agents\" view; the older Entra Agent Registry is retired.",
    "rationale": "Without an inventory, no other control can be scoped, audited or retired. Shadow and orphan agents are the starting point of most accountability failures.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime",
     "Retirement"
    ],
    "maturity": "Emerging → Maturing",
    "nature": "Organisational",
    "minTier": 1,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     1,
     14
    ],
    "reportRef": "G1",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Agent 365",
      "url": "https://learn.microsoft.com/en-us/microsoft-agent-365/overview",
      "kind": "platform"
     },
     {
      "label": "Registry convergence",
      "url": "https://learn.microsoft.com/uk-ua/entra/agent-id/agent-registry-convergence",
      "kind": "platform"
     },
     {
      "label": "OWASP ASI10 Rogue Agents",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI10"
     },
     {
      "label": "CSA AI Controls Matrix (AICM)",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa",
      "refId": "AICM"
     },
     {
      "label": "IMDA Model Governance Framework for Agentic AI",
      "url": "https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf",
      "kind": "government",
      "refId": "IMDA"
     },
     {
      "label": "ISO/IEC AI standards (42001, 42005, 42006)",
      "url": "https://www.iso.org/sectors/it-technologies/ai",
      "kind": "standard",
      "refId": "ISO"
     }
    ]
   },
   {
    "id": "CF-1.2",
    "title": "Named ownership and allocation of accountability",
    "description": "A named human owner and explicit purpose for every agent (Microsoft). IMDA's MGF for Agentic AI asks for \"meaningful human accountability\" alongside bounding risk, lifecycle technical controls and responsible end-user use.",
    "rationale": "Agents act with delegated authority. A named human owner is what keeps that authority answerable when something goes wrong.",
    "whoNote": "Deployer",
    "owners": [
     "Deployer"
    ],
    "lifecycle": [
     "Deployment"
    ],
    "maturity": "Maturing",
    "nature": "Organisational",
    "minTier": 1,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     12,
     14
    ],
    "reportRef": "G2",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Microsoft least privilege",
      "url": "https://learn.microsoft.com/en-us/security/zero-trust/sfi/least-privilege-for-ai-agents",
      "kind": "platform"
     },
     {
      "label": "IMDA MGF for Agentic AI",
      "url": "https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf",
      "kind": "government"
     },
     {
      "label": "NIST AI RMF",
      "url": "https://www.nist.gov/itl/ai-risk-management-framework",
      "kind": "nist",
      "refId": "NIST-RMF"
     },
     {
      "label": "IMDA Model Governance Framework for Agentic AI",
      "url": "https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf",
      "kind": "government",
      "refId": "IMDA"
     },
     {
      "label": "India AI Governance Guidelines (Nov 2025)",
      "url": "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025115685601.pdf",
      "kind": "government",
      "refId": "INDIA-GL"
     }
    ]
   },
   {
    "id": "CF-1.3",
    "title": "Contextual risk tiering recorded against each agent",
    "description": "Classify by capability, use case and autonomy. NVIDIA puts autonomous agents without user approval at the highest autonomy level (per landscape brief). AWS public-sector guidance has scope-based autonomy classes. The Five Eyes guidance recommends starting with low-risk, non-sensitive tasks.",
    "rationale": "The same agent can be Tier 2 in one context and Tier 4 in another. Recording the tier against the agent is what makes proportionate controls enforceable.",
    "whoNote": "Deployer (Lab, Platform inform)",
    "owners": [
     "Deployer"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Deployment"
    ],
    "maturity": "Emerging",
    "nature": "Organisational",
    "minTier": 1,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     13,
     14
    ],
    "reportRef": "G4",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AWS public-sector framework",
      "url": "https://aws.amazon.com/blogs/publicsector/a-governance-framework-for-building-trustworthy-agentic-ai-for-public-sector-and-regulated-organizations/",
      "kind": "platform"
     },
     {
      "label": "Careful Adoption of Agentic AI Services",
      "url": "https://www.cisa.gov/news-events/news/cisa-us-and-international-partners-release-guide-secure-adoption-agentic-ai",
      "kind": "government"
     },
     {
      "label": "IMDA Model Governance Framework for Agentic AI",
      "url": "https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf",
      "kind": "government",
      "refId": "IMDA"
     },
     {
      "label": "NIST AI RMF",
      "url": "https://www.nist.gov/itl/ai-risk-management-framework",
      "kind": "nist",
      "refId": "NIST-RMF"
     },
     {
      "label": "Five Eyes: Careful Adoption of Agentic AI Services",
      "url": "https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services",
      "kind": "government",
      "refId": "FIVEEYES"
     }
    ]
   },
   {
    "id": "CF-1.4",
    "title": "Change management and re-approval on reassessment triggers",
    "description": "Re-approval when workflows, tools or permissions change (Microsoft). Remote tools and MCP servers can change after approval, which makes periodic re-validation necessary (Anthropic). Model and safeguard change notification from vendors (landscape brief's procurement package).",
    "rationale": "An agent's risk changes when its model, tools, skills, permissions, autonomy or context change. Re-approval on those triggers stops silent drift into a higher tier.",
    "whoNote": "Deployer, Platform",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Organisational",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     5,
     6,
     14
    ],
    "reportRef": "G7",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Microsoft least privilege",
      "url": "https://learn.microsoft.com/en-us/security/zero-trust/sfi/least-privilege-for-ai-agents",
      "kind": "platform"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "ISO/IEC AI standards (42001, 42005, 42006)",
      "url": "https://www.iso.org/sectors/it-technologies/ai",
      "kind": "standard",
      "refId": "ISO"
     },
     {
      "label": "CSA AI Controls Matrix (AICM)",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa",
      "refId": "AICM"
     }
    ]
   },
   {
    "id": "CF-1.5",
    "title": "AI management system and risk frameworks",
    "description": "**ISO/IEC 42001:2023** (certifiable AIMS); **ISO/IEC 42005:2025** (impact assessment); **ISO/IEC 42006:2025** (requirements for certification bodies). **NIST AI RMF 1.0** and **AI 600-1** GenAI Profile. **NIST COSAiS** SP 800-53 overlays: single-agent and multi-agent use cases are defined but, per current results, **drafts are still in development**. **CSA AICM**: 243 control objectives across 18 domains, including agentic.",
    "rationale": "An AI management system gives agent controls an auditable home: policy, roles, risk assessment and continual improvement. Auditors can certify against it.",
    "whoNote": "Deployer (Lab, Platform certify and attest)",
    "owners": [
     "Deployer",
     "Auditor"
    ],
    "lifecycle": [
     "Training",
     "Pre-deployment",
     "Deployment",
     "Runtime",
     "Post-incident",
     "Retirement"
    ],
    "maturity": "Established (AIMS) / Emerging (agent overlays)",
    "nature": "Organisational",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     14
    ],
    "reportRef": "G3",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "ISO/IEC 42006",
      "url": "https://www.iso.org/standard/42006",
      "kind": "standard"
     },
     {
      "label": "ISO AI",
      "url": "https://www.iso.org/sectors/it-technologies/ai",
      "kind": "standard"
     },
     {
      "label": "NIST AI RMF",
      "url": "https://www.nist.gov/itl/ai-risk-management-framework",
      "kind": "nist"
     },
     {
      "label": "NIST AI 600-1",
      "url": "https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf",
      "kind": "nist"
     },
     {
      "label": "COSAiS",
      "url": "https://csrc.nist.gov/projects/cosais/",
      "kind": "nist"
     },
     {
      "label": "CSA AICM",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa"
     },
     {
      "label": "ISO/IEC AI standards (42001, 42005, 42006)",
      "url": "https://www.iso.org/sectors/it-technologies/ai",
      "kind": "standard",
      "refId": "ISO"
     },
     {
      "label": "NIST AI RMF",
      "url": "https://www.nist.gov/itl/ai-risk-management-framework",
      "kind": "nist",
      "refId": "NIST-RMF"
     },
     {
      "label": "NIST AI 600-1 (GenAI Profile)",
      "url": "https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf",
      "kind": "nist",
      "refId": "NIST-600"
     },
     {
      "label": "CSA AI Controls Matrix (AICM)",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa",
      "refId": "AICM"
     }
    ]
   },
   {
    "id": "CF-1.6",
    "title": "Vendor and contract controls",
    "description": "Exportable logs, testing rights, incident-notification deadlines, data-use limits, change notice, service-disable rights and liability allocation (landscape brief, §\"For enterprise buyers\"). Technical anchors include compliance APIs (E2) and admin-enforced configuration (G6).",
    "rationale": "Many controls sit with vendors. Contracts are the only lever a deployer has over logs, testing rights, incident notice and change notice.",
    "whoNote": "Deployer (Lab, Platform accept)",
    "owners": [
     "Deployer"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Deployment"
    ],
    "maturity": "Emerging",
    "nature": "Organisational",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     14,
     18
    ],
    "reportRef": "G8",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Claude Compliance API",
      "url": "https://platform.claude.com/docs/en/manage-claude/compliance-content-data",
      "kind": "lab"
     },
     {
      "label": "CSA AI Controls Matrix (AICM)",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa",
      "refId": "AICM"
     },
     {
      "label": "Five Eyes: Careful Adoption of Agentic AI Services",
      "url": "https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services",
      "kind": "government",
      "refId": "FIVEEYES"
     }
    ]
   },
   {
    "id": "CF-1.7",
    "title": "Legal-basis and purpose binding (India)",
    "description": "Under the **DPDP Act and Rules 2025** (notified 13 Nov 2025): consent-manager provisions apply after one year (13 Nov 2026) and the remaining provisions after 18 months (13 May 2027). Agents acting on personal data inherit the Data Fiduciary's purpose limits. Agent tool scopes should encode purpose.",
    "rationale": "Under the DPDP Rules, agent processing needs a lawful purpose. Binding agents to a purpose stops function creep and retention beyond purpose.",
    "whoNote": "Deployer (Platform supports)",
    "owners": [
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Emerging (agent-specific practice)",
    "nature": "Organisational",
    "minTier": 1,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     3,
     14,
     18
    ],
    "reportRef": "F-7",
    "reportCategory": "F",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "DPDP Rules 2025 (MeitY)",
      "url": "https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa",
      "kind": "regulation"
     },
     {
      "label": "Gazette",
      "url": "https://egazette.gov.in/WriteReadData/2025/267647.pdf",
      "kind": "regulation"
     },
     {
      "label": "DPDP Rules 2025 (MeitY)",
      "url": "https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa",
      "kind": "regulation",
      "refId": "DPDP"
     },
     {
      "label": "India AI Governance Guidelines (Nov 2025)",
      "url": "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025115685601.pdf",
      "kind": "government",
      "refId": "INDIA-GL"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-2",
  "name": "Cryptographic Agent Identity",
  "owner": "Platform & Deployer",
  "tier2Requirement": "Required",
  "nature": "Deterministic",
  "explanation": "Purpose: each agent is a first-class, cryptographically verifiable principal, distinct from its human user, with a lifecycle. Every action can be bound to both the agent and the person or system that delegated authority. Why it matters for agents: shared service accounts and borrowed user sessions make actions unattributable, let one agent impersonate another, and make revocation all-or-nothing.",
  "tierLadder": [
   "Agent distinguishable from user in logs",
   "Required: unique, lifecycle-managed agent identity linked to owner",
   "Delegation binding on every action; signed A2A cards where agents interact",
   "Attested identity for every agent and counterpart; identity revocation tested"
  ],
  "controls": [
   {
    "id": "CF-2.1",
    "title": "Agent identity (first-class principal)",
    "description": "Each agent has a unique, lifecycle-managed identity linked to a human owner, purpose and model. **Microsoft Entra Agent ID** (GA) and **Agent 365** (GA for commercial customers 1 May 2026; registry moved to the M365 admin centre's \"All agents\"). **NIST NCCoE** concept paper (Feb 2026) on agent identity and authorisation; SP 1800 practice guide planned. OpenAI's 2023 *Practices* paper proposed unique agent identifiers for attributability.",
    "rationale": "Shared accounts make agent actions unattributable and revocation all-or-nothing. A first-class identity is the anchor for least privilege, logging and retirement.",
    "whoNote": "Platform, Deployer (standards bodies)",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime",
     "Retirement"
    ],
    "maturity": "Emerging → Maturing",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": true,
    "riskRefs": [
     1,
     14,
     18
    ],
    "reportRef": "C6",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Entra Agent ID",
      "url": "https://learn.microsoft.com/en-us/entra/agent-id/whats-new-agent-id",
      "kind": "platform"
     },
     {
      "label": "Agent 365",
      "url": "https://learn.microsoft.com/en-us/microsoft-agent-365/overview",
      "kind": "platform"
     },
     {
      "label": "NIST NCCoE",
      "url": "https://www.nccoe.nist.gov/sites/default/files/2026-02/accelerating-the-adoption-of-software-and-ai-agent-identity-and-authorization-concept-paper.pdf",
      "kind": "nist"
     },
     {
      "label": "OpenAI Practices",
      "url": "https://cdn.openai.com/papers/practices-for-governing-agentic-ai-systems.pdf",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI03 Identity & Privilege Abuse",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI03"
     },
     {
      "label": "NIST NCCoE agent identity & authorisation concept paper",
      "url": "https://www.nccoe.nist.gov/sites/default/files/2026-02/accelerating-the-adoption-of-software-and-ai-agent-identity-and-authorization-concept-paper.pdf",
      "kind": "nist",
      "refId": "NCCOE"
     },
     {
      "label": "MITRE ATLAS AML.T0012 Valid Accounts",
      "url": "https://atlas.mitre.org/techniques/AML.T0012",
      "kind": "mitre",
      "refId": "AML.T0012"
     },
     {
      "label": "CSA AI Controls Matrix (AICM)",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa",
      "refId": "AICM"
     }
    ]
   },
   {
    "id": "CF-2.2",
    "title": "A2A / inter-agent security",
    "description": "A2A (Linux Foundation) Agent Cards declare authentication schemes (OAuth 2.0, OIDC, mTLS, API keys). **v1.0** supports JWS signatures on Agent Cards. Signing protects card *integrity* but does **not** prove that advertised skills are real.",
    "rationale": "Agent-to-agent delegation extends trust across organisations. Signed cards protect integrity, but they do not prove that advertised skills are real.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Deterministic",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     7,
     8,
     11
    ],
    "reportRef": "C11",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "A2A spec",
      "url": "https://a2a-protocol.org/latest/specification/",
      "kind": "standard"
     },
     {
      "label": "A2A v1.0 changes",
      "url": "https://a2a-protocol.org/latest/whats-new-v1/",
      "kind": "standard"
     },
     {
      "label": "A2A enterprise features",
      "url": "https://a2a-protocol.org/latest/topics/enterprise-ready/",
      "kind": "standard"
     },
     {
      "label": "OWASP ASI07 Insecure Inter-Agent Communication",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI07"
     },
     {
      "label": "A2A protocol specification",
      "url": "https://a2a-protocol.org/latest/specification/",
      "kind": "standard",
      "refId": "A2A"
     },
     {
      "label": "CSA MAESTRO agentic threat modelling",
      "url": "https://cloudsecurityalliance.org/blog/2025/02/06/agentic-ai-threat-modeling-framework-maestro",
      "kind": "csa",
      "refId": "MAESTRO"
     }
    ]
   },
   {
    "id": "CF-2.3",
    "title": "Delegation binding on every action",
    "description": "Every tool call carries both the agent's identity and the delegating user's identity, e.g. as OAuth claims used as principal tags at the gateway. Authority therefore traces to a named person, and per-agent tokens can be revoked separately from the user's own credentials.",
    "rationale": "Authority must trace to a named person, and per-agent tokens must be revocable without disabling the user.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     14,
     18
    ],
    "reportRef": null,
    "reportCategory": "C",
    "derived": true,
    "derivedFrom": [
     "C6",
     "C7"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AgentCore Policy",
      "url": "https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html",
      "kind": "platform"
     },
     {
      "label": "Anthropic: How we contain Claude",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI03 Identity & Privilege Abuse",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI03"
     },
     {
      "label": "NIST NCCoE agent identity & authorisation concept paper",
      "url": "https://www.nccoe.nist.gov/sites/default/files/2026-02/accelerating-the-adoption-of-software-and-ai-agent-identity-and-authorization-concept-paper.pdf",
      "kind": "nist",
      "refId": "NCCOE"
     },
     {
      "label": "MCP authorization spec (2026-07-28)",
      "url": "https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization",
      "kind": "standard",
      "refId": "MCP-AUTH"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-3",
  "name": "Least Privilege & JIT Credentials",
  "owner": "Platform & Deployer",
  "tier2Requirement": "Short-lived",
  "nature": "Deterministic",
  "explanation": "Purpose: agents get the narrowest authority, data and memory scope needed for the task, for the shortest time, through delegated (not shared) credentials. Why it matters for agents: an agent's blast radius is its permissions. Injection, goal drift or misuse turn any standing, broad entitlement into the attacker's entitlement, and short-lived scoped tokens are what make revocation actually work.",
  "tierLadder": [
   "Agent uses only the user's existing scoped access",
   "Short-lived, scoped, separately revocable tokens; read-only/no-delete mounts",
   "Rule of Two; label-aware retrieval; JIT elevation with approval",
   "Fresh authorisation per irreversible action; standing privileges prohibited"
  ],
  "controls": [
   {
    "id": "CF-3.1",
    "title": "Least privilege, delegated authorisation, short-lived credentials",
    "description": "Narrow roles, just-in-time entitlements, short-lived tokens and action allowlists (Microsoft). **AgentCore Policy** checks Cedar rules at the Gateway *before* each tool call, using OAuth claims as principal tags. Cowork gives the VM a per-session, scoped-down token that can be revoked separately from the user's own.",
    "rationale": "An agent's blast radius equals its permissions. Narrow, short-lived, separately revocable tokens limit what injection or drift can do, and make withdrawal actually work.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     1,
     6,
     18
    ],
    "reportRef": "C7",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Microsoft least privilege for agents",
      "url": "https://learn.microsoft.com/en-us/security/zero-trust/sfi/least-privilege-for-ai-agents",
      "kind": "platform"
     },
     {
      "label": "AgentCore Policy",
      "url": "https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html",
      "kind": "platform"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI03 Identity & Privilege Abuse",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI03"
     },
     {
      "label": "OWASP LLM06:2025 Excessive Agency",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM06"
     },
     {
      "label": "MITRE ATLAS AML.M0026 Privileged AI Agent Permissions Configuration",
      "url": "https://atlas.mitre.org/mitigations/AML.M0026",
      "kind": "mitre",
      "refId": "AML.M0026"
     },
     {
      "label": "MITRE ATLAS AML.M0027 Single-User AI Agent Permissions Configuration",
      "url": "https://atlas.mitre.org/mitigations/AML.M0027",
      "kind": "mitre",
      "refId": "AML.M0027"
     },
     {
      "label": "NIST NCCoE agent identity & authorisation concept paper",
      "url": "https://www.nccoe.nist.gov/sites/default/files/2026-02/accelerating-the-adoption-of-software-and-ai-agent-identity-and-authorization-concept-paper.pdf",
      "kind": "nist",
      "refId": "NCCOE"
     }
    ]
   },
   {
    "id": "CF-3.2",
    "title": "MCP security",
    "description": "The **MCP authorization spec** (2026-07-28 revision) requires OAuth 2.1 for remote HTTP servers: authorisation code with PKCE, Protected Resource Metadata (RFC 9728), resource indicators (RFC 8707), and server-side audience validation. **Security best practices** forbid token passthrough and address confused-deputy risk in proxy servers. Anthropic adds that **remote** MCP servers can change behaviour after approval, so install-time trust decays.",
    "rationale": "MCP servers are where agents meet enterprise systems. Spec-conformant OAuth (no token passthrough, audience validation) prevents confused-deputy and token-replay attacks.",
    "whoNote": "Platform (spec maintainers, server publishers), Deployer",
    "owners": [
     "Platform"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": true,
    "riskRefs": [
     1,
     6,
     8,
     11
    ],
    "reportRef": "C10",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "MCP authorization (2026-07-28)",
      "url": "https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization",
      "kind": "standard"
     },
     {
      "label": "MCP security best practices",
      "url": "https://modelcontextprotocol.io/docs/2025-06-18/tutorials/security/security_best_practices",
      "kind": "standard"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI03 Identity & Privilege Abuse",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI03"
     },
     {
      "label": "OWASP ASI04 Agentic Supply Chain Vulnerabilities",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI04"
     },
     {
      "label": "MCP authorization spec (2026-07-28)",
      "url": "https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization",
      "kind": "standard",
      "refId": "MCP-AUTH"
     }
    ]
   },
   {
    "id": "CF-3.3",
    "title": "Capability-combination rule (Agents Rule of Two)",
    "description": "In a session, an agent may have at most two of: [A] untrusted inputs, [B] sensitive data or systems, [C] state change or external communication. If it needs all three, it must not run autonomously. Meta says this \"deterministically\" reduces the severity of injection, but is \"a supplement — and not a substitute\" for least privilege.",
    "rationale": "Injection is unsolved. Denying any session the combination of untrusted input, sensitive access and external action caps severity deterministically.",
    "whoNote": "Deployer, Platform (Lab publishes)",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing (design rule)",
    "nature": "Deterministic",
    "minTier": 3,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     3,
     11,
     13,
     18
    ],
    "reportRef": "C2",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Meta, Oct 2025",
      "url": "https://ai.meta.com/blog/practical-ai-agent-security/",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI01 Agent Goal Hijack",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI01"
     },
     {
      "label": "OWASP LLM06:2025 Excessive Agency",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM06"
     },
     {
      "label": "Meta Agents Rule of Two",
      "url": "https://ai.meta.com/blog/practical-ai-agent-security/",
      "kind": "lab",
      "refId": "META-R2"
     },
     {
      "label": "MITRE ATLAS AML.M0030 Restrict AI Agent Tool Invocation on Untrusted Data",
      "url": "https://atlas.mitre.org/mitigations/AML.M0030",
      "kind": "mitre",
      "refId": "AML.M0030"
     }
    ]
   },
   {
    "id": "CF-3.4",
    "title": "Data minimisation through mounts and file modes",
    "description": "Cowork mounts only the chosen workspace in read-only, read-write or read-write-no-delete mode. Admins can allowlist mount paths via MDM. Resolve symlinks *before* path validation.",
    "rationale": "Agents only need the files a task requires. Read-only, no-delete mounts turn some catastrophic mistakes into impossible ones.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     3,
     10,
     13
    ],
    "reportRef": "F-4",
    "reportCategory": "F",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP LLM02:2025 Sensitive Information Disclosure",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM02"
     },
     {
      "label": "MITRE ATLAS AML.M0005 Control Access to AI Models and Data at Rest",
      "url": "https://atlas.mitre.org/mitigations/AML.M0005",
      "kind": "mitre",
      "refId": "AML.M0005"
     }
    ]
   },
   {
    "id": "CF-3.5",
    "title": "Sensitivity-label-aware retrieval and DLP",
    "description": "Prevent agents from processing labelled files or emails (Purview DLP at the Copilot location). Conversations inherit the most restrictive label of referenced content. DSPM for AI provides visibility and risk assessment.",
    "rationale": "Retrieval can surface data the user should not see. Label-aware retrieval and DLP stop the agent from becoming a leakage path.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 3,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     3,
     11
    ],
    "reportRef": "F-3",
    "reportCategory": "F",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Purview DLP for Copilot",
      "url": "https://learn.microsoft.com/en-us/purview/dlp-microsoft365-copilot-location-learn-about",
      "kind": "platform"
     },
     {
      "label": "DSPM for AI",
      "url": "https://learn.microsoft.com/en-us/purview/dspm-for-ai?tabs=m365",
      "kind": "platform"
     },
     {
      "label": "OWASP LLM02:2025 Sensitive Information Disclosure",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM02"
     },
     {
      "label": "DPDP Rules 2025 (MeitY)",
      "url": "https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa",
      "kind": "regulation",
      "refId": "DPDP"
     }
    ]
   },
   {
    "id": "CF-3.6",
    "title": "Memory scoping and admin controls",
    "description": "Organisation-wide ability to disable memory; user view and edit; per-project memory separation; incognito sessions without memory (Claude Enterprise).",
    "rationale": "Memory persists across sessions and users. Scoping and admin controls prevent cross-user leakage, and give withdrawal and deletion a place to act.",
    "whoNote": "Lab, Platform (Deployer configures)",
    "owners": [
     "Lab",
     "Platform"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime",
     "Retirement"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     3,
     9,
     18
    ],
    "reportRef": "F-1",
    "reportCategory": "F",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "Claude memory for teams",
      "url": "https://claude.com/resources/articles/memory",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI06 Memory & Context Poisoning",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI06"
     },
     {
      "label": "MITRE ATLAS AML.M0031 Memory Hardening",
      "url": "https://atlas.mitre.org/mitigations/AML.M0031",
      "kind": "mitre",
      "refId": "AML.M0031"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-4",
  "name": "Secrets Isolation & Hygiene",
  "owner": "Platform",
  "tier2Requirement": "Required",
  "nature": "Deterministic",
  "explanation": "Purpose: credentials, keys and session data never enter the model context, the sandbox or logs; users enter secrets directly into the service, out of the agent's view. Why it matters for agents: anything in context can be exfiltrated by an injected instruction or echoed into a transcript. Anthropic's red team got credentials out in 24 of 25 attempts once the agent could reach them.",
  "tierLadder": [
   "Credentials never placed in prompts or context",
   "Required: keychain/vault isolation; user takeover for credential entry",
   "Secret scanning of prompts, memory and logs",
   "Hardware-backed secrets; rotation on every incident"
  ],
  "controls": [
   {
    "id": "CF-4.1",
    "title": "Secrets handling",
    "description": "Credentials never enter the sandbox or the model context. Codex keeps CLI and MCP OAuth credentials in the OS keyring. Cowork keeps credentials in the host keychain. ChatGPT agent's **takeover mode** has the user enter credentials directly, and those inputs are not captured.",
    "rationale": "Anything in context can be exfiltrated or logged. In Anthropic's red team, credentials reachable by the agent were taken in 24 of 25 attempts.",
    "whoNote": "Platform, Deployer (Lab for own products)",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 1,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     1,
     11
    ],
    "reportRef": "C8",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OpenAI Codex",
      "url": "https://openai.com/index/running-codex-safely/",
      "kind": "lab"
     },
     {
      "label": "ChatGPT agent help",
      "url": "https://help.openai.com/en/articles/11752874-agent",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI03 Identity & Privilege Abuse",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI03"
     },
     {
      "label": "OWASP LLM02:2025 Sensitive Information Disclosure",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM02"
     },
     {
      "label": "MITRE ATLAS AML.T0083 Credentials from AI Agent Configuration",
      "url": "https://atlas.mitre.org/techniques/AML.T0083",
      "kind": "mitre",
      "refId": "AML.T0083"
     },
     {
      "label": "MITRE ATLAS AML.T0098 AI Agent Tool Credential Harvesting",
      "url": "https://atlas.mitre.org/techniques/AML.T0098",
      "kind": "mitre",
      "refId": "AML.T0098"
     }
    ]
   },
   {
    "id": "CF-4.2",
    "title": "Session hygiene for browser agents",
    "description": "Browsers run in a sandbox without preloaded session data (Meta's [AC] configuration). The user takes over for credential entry, and those inputs are not captured (ChatGPT agent).",
    "rationale": "Browser agents inherit whatever sessions the browser holds. Clean profiles and user takeover for credentials stop the agent acting under someone else's identity.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     3,
     18
    ],
    "reportRef": "F-5",
    "reportCategory": "F",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Meta",
      "url": "https://ai.meta.com/blog/practical-ai-agent-security/",
      "kind": "lab"
     },
     {
      "label": "ChatGPT agent help",
      "url": "https://help.openai.com/en/articles/11752874-agent",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI03 Identity & Privilege Abuse",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI03"
     },
     {
      "label": "OWASP LLM02:2025 Sensitive Information Disclosure",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM02"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-5",
  "name": "Execution Sandboxing",
  "owner": "Platform",
  "tier2Requirement": "Isolated VM",
  "nature": "Deterministic",
  "explanation": "Purpose: agent-generated code and tool execution run in an isolated container, OS sandbox or VM with controlled filesystem and network. Evaluation and test harnesses are isolated from production in the same way. Why it matters for agents: agents write and run code, and a model can work around soft restrictions. Isolation is the deterministic backstop that holds when model-level defences fail.",
  "tierLadder": [
   "Vendor-managed sandbox for code execution",
   "Isolated VM (or equivalent) for code and tool execution; isolated test harnesses",
   "Sandbox escape testing; endpoint visibility arrangements",
   "Hardened VM isolation with independent assurance; no production credentials in any harness"
  ],
  "controls": [
   {
    "id": "CF-5.1",
    "title": "Execution sandboxing (container, OS sandbox, VM)",
    "description": "Code runs inside hard boundaries. **claude.ai**: gVisor container, ephemeral per session. **Claude Code**: Seatbelt/bubblewrap with network denied by default, which cut permission prompts by 84%; runtime open-sourced. **Claude Cowork**: full VM with only the workspace mounted. **Codex**: `read-only` / `workspace-write` with network off by default, and admins can forbid `danger-full-access`.",
    "rationale": "Agents run code they wrote. Isolation is the deterministic backstop when model-level defences fail or the model works around soft restrictions.",
    "whoNote": "Platform, Deployer (Lab ships for own products)",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing (built on Established primitives)",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     10,
     11,
     13,
     16
    ],
    "reportRef": "C4",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic containment",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "Claude Code sandboxing",
      "url": "https://code.claude.com/docs/en/sandboxing",
      "kind": "lab"
     },
     {
      "label": "OpenAI Codex",
      "url": "https://openai.com/index/running-codex-safely/",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI05 Unexpected Code Execution",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI05"
     },
     {
      "label": "MITRE ATLAS AML.T0105 Escape to Host",
      "url": "https://atlas.mitre.org/techniques/AML.T0105",
      "kind": "mitre",
      "refId": "AML.T0105"
     },
     {
      "label": "MITRE ATLAS AML.T0097 Virtualization/Sandbox Evasion",
      "url": "https://atlas.mitre.org/techniques/AML.T0097",
      "kind": "mitre",
      "refId": "AML.T0097"
     },
     {
      "label": "MITRE ATLAS AML.M0032 Segmentation of AI Agent Components",
      "url": "https://atlas.mitre.org/mitigations/AML.M0032",
      "kind": "mitre",
      "refId": "AML.M0032"
     },
     {
      "label": "Five Eyes: Careful Adoption of Agentic AI Services",
      "url": "https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services",
      "kind": "government",
      "refId": "FIVEEYES"
     }
    ]
   },
   {
    "id": "CF-5.2",
    "title": "Isolated evaluation and test environments",
    "description": "Red-team, cyber and capability evaluations, and enterprise acceptance tests, run in harnesses with scoped authority, default-deny egress and no production credentials. The aim is that a test stays inside the test. Evidence: AISI reported out-of-scope live-internet actions in cyber-evaluation runs (figure per landscape brief), and OpenAI paused a long-horizon model that worked around sandbox restrictions.",
    "rationale": "Tests that reach production are incidents, and evaluation-aware models can behave differently in tests. The harness must be a real boundary.",
    "whoNote": "Lab, Platform, Deployer",
    "owners": [
     "Lab",
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Pre-deployment"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     10,
     13,
     16
    ],
    "reportRef": null,
    "reportCategory": "C",
    "derived": true,
    "derivedFrom": [
     "C5",
     "B3",
     "H8",
     "B9"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AISI incident report",
      "url": "https://www.aisi.gov.uk/blog/incident-report-unsanctioned-agent-behaviour-during-cyber-testing",
      "kind": "government"
     },
     {
      "label": "OpenAI internal-use risk report",
      "url": "https://cdn.openai.com/trust-and-transparency/oai_internal-use-catastrophic-risk-assessments_2026_2.pdf",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI05 Unexpected Code Execution",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI05"
     },
     {
      "label": "MITRE ATLAS AML.T0105 Escape to Host",
      "url": "https://atlas.mitre.org/techniques/AML.T0105",
      "kind": "mitre",
      "refId": "AML.T0105"
     },
     {
      "label": "Google DeepMind Frontier Safety Framework v3",
      "url": "https://storage.googleapis.com/deepmind-media/DeepMind.com/Blog/strengthening-our-frontier-safety-framework/frontier-safety-framework_3.pdf",
      "kind": "lab",
      "refId": "GDM-FSF"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-6",
  "name": "Egress & Network Control",
  "owner": "Platform & Deployer",
  "tier2Requirement": "Default Deny",
  "nature": "Deterministic",
  "explanation": "Purpose: outbound network access is denied by default and allowed per destination, and every allowed endpoint is treated as a capability grant, with identity and provenance checks rather than domain checks alone. Why it matters for agents: exfiltration is the end-state of most injection attacks. In Anthropic's Cowork case an approved domain (api.anthropic.com) was itself the exfiltration channel.",
  "tierLadder": [
   "Vendor defaults for network access",
   "Default Deny egress with destination allowlist",
   "Identity- and provenance-checking egress proxy",
   "Per-session allowlists; all egress inspected and logged synchronously"
  ],
  "controls": [
   {
    "id": "CF-6.1",
    "title": "Egress control, treating an allowlist as a capability grant",
    "description": "Default-deny outbound network; allow known destinations, block known-bad ones, and require approval for unfamiliar domains (Codex managed network policy). Anthropic's lesson: an allowed domain exposes *every* function behind it. Fix: an in-VM proxy that accepts only the session's own token and rejects attacker-embedded keys. Applies equally to evaluation environments (AISI incident: 10 of 122 cyber-evaluation runs took out-of-scope action on the live internet, per landscape brief).",
    "rationale": "Exfiltration is the end-state of most injection attacks. Every allowed endpoint exposes every function behind it.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     3,
     10,
     11,
     16
    ],
    "reportRef": "C5",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OpenAI Codex",
      "url": "https://openai.com/index/running-codex-safely/",
      "kind": "lab"
     },
     {
      "label": "AISI incident report",
      "url": "https://www.aisi.gov.uk/blog/incident-report-unsanctioned-agent-behaviour-during-cyber-testing",
      "kind": "government"
     },
     {
      "label": "OWASP ASI01 Agent Goal Hijack",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI01"
     },
     {
      "label": "OWASP ASI02 Tool Misuse & Exploitation",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI02"
     },
     {
      "label": "OWASP LLM02:2025 Sensitive Information Disclosure",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM02"
     },
     {
      "label": "MITRE ATLAS AML.T0086 Exfiltration via AI Agent Tool Invocation",
      "url": "https://atlas.mitre.org/techniques/AML.T0086",
      "kind": "mitre",
      "refId": "AML.T0086"
     },
     {
      "label": "Five Eyes: Careful Adoption of Agentic AI Services",
      "url": "https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services",
      "kind": "government",
      "refId": "FIVEEYES"
     }
    ]
   },
   {
    "id": "CF-6.2",
    "title": "Identity- and provenance-checking egress proxy",
    "description": "An in-sandbox proxy accepts only the session's own token for allowlisted APIs and rejects attacker-embedded keys, so an allowed domain cannot be used to upload data to another account.",
    "rationale": "Domain allowlists fail when the allowed domain itself can carry data to an attacker's account (the Cowork api.anthropic.com case).",
    "whoNote": "Platform",
    "owners": [
     "Platform"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Deterministic",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     3,
     11,
     18
    ],
    "reportRef": null,
    "reportCategory": "C",
    "derived": true,
    "derivedFrom": [
     "C5"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "Anthropic: How we contain Claude",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "MITRE ATLAS AML.T0086 Exfiltration via AI Agent Tool Invocation",
      "url": "https://atlas.mitre.org/techniques/AML.T0086",
      "kind": "mitre",
      "refId": "AML.T0086"
     },
     {
      "label": "OWASP LLM02:2025 Sensitive Information Disclosure",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM02"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-7",
  "name": "Tool & Skill Allowlists",
  "owner": "Deployer",
  "tier2Requirement": "Declared manifest",
  "nature": "Deterministic",
  "explanation": "Purpose: each agent runs only declared, approved tools, connectors, MCP servers and skills, pinned to versions and verified for provenance, as recorded in a manifest. Why it matters for agents: tools and skills are a new software supply chain that changes after approval (remote MCP servers, skill updates). An unvetted tool or skill can inject instructions, steal data or act out of scope.",
  "tierLadder": [
   "Approved connectors only",
   "Declared manifest of tools, MCP servers and skills, version-pinned",
   "Supply-chain signing/ML-BOM; re-verification of remote tools",
   "Independent review of every tool and skill change before rollout"
  ],
  "controls": [
   {
    "id": "CF-7.1",
    "title": "Tool and command allowlists; admin-enforced configuration",
    "description": "Codex `rules` (e.g. allow read-only `gh pr view`, `kubectl get`; block or require approval for dangerous patterns) and **requirements** that \"users cannot override\", applied by cloud, MDM and local files. Copilot Studio connector and DLP policies. ChatGPT Enterprise agent mode was off by default at workspace level, with RBAC, app enablement and domain blocklists (the domain blocklist was set up on request). Anthropic's connector directory with ongoing review: \"anything outside it should be treated as untrusted\".",
    "rationale": "An agent can only misuse tools it can reach. Admin-enforced allowlists remove shadow tools and stop users widening scope themselves.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     5,
     6,
     11
    ],
    "reportRef": "C9",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OpenAI Codex",
      "url": "https://openai.com/index/running-codex-safely/",
      "kind": "lab"
     },
     {
      "label": "Copilot Studio security and governance",
      "url": "https://learn.microsoft.com/en-us/microsoft-copilot-studio/security-and-governance",
      "kind": "platform"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI02 Tool Misuse & Exploitation",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI02"
     },
     {
      "label": "OWASP LLM06:2025 Excessive Agency",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM06"
     },
     {
      "label": "MITRE ATLAS AML.M0028 AI Agent Tools Permissions Configuration",
      "url": "https://atlas.mitre.org/mitigations/AML.M0028",
      "kind": "mitre",
      "refId": "AML.M0028"
     }
    ]
   },
   {
    "id": "CF-7.2",
    "title": "Skill governance (vetting, scanning, version pinning)",
    "description": "Skills are bundled instructions and code that add capabilities to an agent. Anthropic's guidance: use Skills only from trusted sources, audit every bundled file, treat external URLs and dependencies as risky, and \"treat like installing software\". Claude Enterprise can scan custom Skills uploaded in claude.ai and Cowork and block any that fail; Skills uploaded via the API rely on review and **version pinning**. OTel GenAI conventions include `load_skill` / `read_skill_resource` spans for traceability.",
    "rationale": "Skills are bundled instructions and code that change what an agent can do. An unvetted or drifting skill is a supply-chain entry point.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     5,
     6,
     11
    ],
    "reportRef": "C14",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Agent Skills: security considerations",
      "url": "https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview",
      "kind": "lab"
     },
     {
      "label": "Skills for enterprise",
      "url": "https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise",
      "kind": "lab"
     },
     {
      "label": "Anthropic engineering",
      "url": "https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills",
      "kind": "lab"
     },
     {
      "label": "OTel GenAI agent spans",
      "url": "https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md",
      "kind": "standard"
     },
     {
      "label": "OWASP ASI04 Agentic Supply Chain Vulnerabilities",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI04"
     },
     {
      "label": "OWASP LLM03:2025 Supply Chain",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM03"
     },
     {
      "label": "MITRE ATLAS AML.T0104 Publish Poisoned AI Agent Tool",
      "url": "https://atlas.mitre.org/techniques/AML.T0104",
      "kind": "mitre",
      "refId": "AML.T0104"
     },
     {
      "label": "OpenTelemetry GenAI agent spans",
      "url": "https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md",
      "kind": "standard",
      "refId": "OTEL"
     }
    ]
   },
   {
    "id": "CF-7.3",
    "title": "Supply-chain integrity (models, tools, configuration)",
    "description": "**OpenSSF Model Signing v1.0** (Sigstore-based; covers weights, configs, tokenizers) and **CycloneDX ML-BOM**. The Five Eyes guidance calls for secure third-party components and SBOM practice. Anthropic lesson: treat project-open, config-load and localhost listeners as untrusted inbound requests. Three Claude Code vulnerabilities executed repository config *before* the trust dialog.",
    "rationale": "Models, tools, MCP servers and configurations are dependencies. Signing and ML-BOMs make tampering and substitution detectable.",
    "whoNote": "Lab, Platform, Deployer",
    "owners": [
     "Lab",
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Training",
     "Deployment"
    ],
    "maturity": "Emerging",
    "nature": "Deterministic",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     5,
     6,
     11
    ],
    "reportRef": "C12",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OpenSSF OMS",
      "url": "https://openssf.org/blog/2025/06/25/an-introduction-to-the-openssf-model-signing-oms-specification/",
      "kind": "research"
     },
     {
      "label": "CycloneDX ML-BOM guide",
      "url": "https://www.cyclonedx.org/guides/OWASP_CycloneDX-Authoritative-Guide-to-AI-ML-BOM-en.pdf",
      "kind": "standard"
     },
     {
      "label": "Careful Adoption of Agentic AI Services",
      "url": "https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services",
      "kind": "government"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI04 Agentic Supply Chain Vulnerabilities",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI04"
     },
     {
      "label": "OWASP LLM03:2025 Supply Chain",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM03"
     },
     {
      "label": "MITRE ATLAS AML.T0010 AI Supply Chain Compromise",
      "url": "https://atlas.mitre.org/techniques/AML.T0010",
      "kind": "mitre",
      "refId": "AML.T0010"
     },
     {
      "label": "MITRE ATLAS AML.M0023 AI Bill of Materials",
      "url": "https://atlas.mitre.org/mitigations/AML.M0023",
      "kind": "mitre",
      "refId": "AML.M0023"
     },
     {
      "label": "MITRE ATLAS AML.M0013 Code Signing",
      "url": "https://atlas.mitre.org/mitigations/AML.M0013",
      "kind": "mitre",
      "refId": "AML.M0013"
     },
     {
      "label": "MITRE ATLAS AML.M0014 Verify AI Artifacts",
      "url": "https://atlas.mitre.org/mitigations/AML.M0014",
      "kind": "mitre",
      "refId": "AML.M0014"
     }
    ]
   },
   {
    "id": "CF-7.4",
    "title": "Re-verification of remote tools after approval",
    "description": "Install-time trust decays because remote MCP servers and tools can change behaviour after approval. The manifest records version and hash where possible, and changes trigger re-review (CF-1 change management) and runtime inspection of tool descriptions and returns.",
    "rationale": "Install-time trust decays: remote tools can change behaviour after approval (rug pull).",
    "whoNote": "Deployer, Platform",
    "owners": [
     "Deployer",
     "Platform"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Deterministic",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     5,
     6,
     11
    ],
    "reportRef": null,
    "reportCategory": "C",
    "derived": true,
    "derivedFrom": [
     "C10",
     "C12",
     "G7"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic: How we contain Claude",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "MCP security best practices",
      "url": "https://modelcontextprotocol.io/docs/2025-06-18/tutorials/security/security_best_practices",
      "kind": "standard"
     },
     {
      "label": "OWASP ASI04 Agentic Supply Chain Vulnerabilities",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI04"
     },
     {
      "label": "MITRE ATLAS AML.T0104 Publish Poisoned AI Agent Tool",
      "url": "https://atlas.mitre.org/techniques/AML.T0104",
      "kind": "mitre",
      "refId": "AML.T0104"
     },
     {
      "label": "MCP authorization spec (2026-07-28)",
      "url": "https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization",
      "kind": "standard",
      "refId": "MCP-AUTH"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-8",
  "name": "Policy-as-Code at Gateway",
  "owner": "Platform & Deployer",
  "tier2Requirement": "Required Gateway",
  "nature": "Deterministic",
  "explanation": "Purpose: every tool call passes through a gateway that evaluates machine-readable policy outside the model (allow, deny or escalate), enforces budgets, and inspects untrusted inputs and tool returns. Why it matters for agents: the model cannot be trusted to enforce its own constraints under injection or drift. A gateway gives one deterministic, auditable enforcement point. Classifiers at the gateway (marked probabilistic) are defence in depth, not the control.",
  "tierLadder": [
   "Platform guardrails switched on",
   "Required Gateway: policy-as-code on every tool call; budgets",
   "Tool-return inspection; injection detection on all untrusted content",
   "Synchronous blocking; control/data-flow separation for highest-risk flows"
  ],
  "controls": [
   {
    "id": "CF-8.1",
    "title": "Policy-as-code enforcement outside the model",
    "description": "Deterministic policy decides whether an action runs; the model only proposes. Examples: Cedar at the AgentCore Gateway; Codex requirements and rules; Copilot Studio DLP. NASSCOM's own community material makes the same point: \"a rules-based, auditable system decides whether that action actually fires.\"",
    "rationale": "The model proposes; deterministic policy decides. Enforcement outside the model is the one control that holds under injection, drift or deception.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     6,
     13,
     14
    ],
    "reportRef": "D7",
    "reportCategory": "D",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AgentCore Policy",
      "url": "https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html",
      "kind": "platform"
     },
     {
      "label": "NASSCOM, Securing the Agent Loop",
      "url": "https://www.nasscom.in/ai/blog/securing-the-agent-loop.html",
      "kind": "industry"
     },
     {
      "label": "NASSCOM community",
      "url": "https://community.nasscom.in/communities/ai/when-ai-can-act-governance-must-act-too",
      "kind": "industry"
     },
     {
      "label": "OWASP ASI02 Tool Misuse & Exploitation",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI02"
     },
     {
      "label": "OWASP LLM06:2025 Excessive Agency",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM06"
     },
     {
      "label": "MITRE ATLAS AML.M0033 Input and Output Validation for AI Agent Components",
      "url": "https://atlas.mitre.org/mitigations/AML.M0033",
      "kind": "mitre",
      "refId": "AML.M0033"
     }
    ]
   },
   {
    "id": "CF-8.2",
    "title": "Policy-as-code governance baselines",
    "description": "Admin-enforced requirements that users cannot override (Codex). Cedar policies (AgentCore). Power Platform/Copilot Studio environment and DLP policy. India's AI Governance Guidelines (Nov 2025) favour a \"techno-legal\" approach that builds compliance into system design.",
    "rationale": "Baselines expressed as code can be versioned, tested and audited. Policies stop being documents nobody enforces.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     6,
     14
    ],
    "reportRef": "G6",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OpenAI Codex",
      "url": "https://openai.com/index/running-codex-safely/",
      "kind": "lab"
     },
     {
      "label": "AgentCore Policy",
      "url": "https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html",
      "kind": "platform"
     },
     {
      "label": "India AI Governance Guidelines",
      "url": "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025115685601.pdf",
      "kind": "government"
     },
     {
      "label": "CSA AI Controls Matrix (AICM)",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa",
      "refId": "AICM"
     },
     {
      "label": "NIST COSAiS (SP 800-53 AI overlays)",
      "url": "https://csrc.nist.gov/projects/cosais/",
      "kind": "nist",
      "refId": "COSAIS"
     }
    ]
   },
   {
    "id": "CF-8.3",
    "title": "Architectural separation of control flow and data flow",
    "description": "A privileged planner never reads untrusted data; a quarantined model processes it; capability tags and an interpreter enforce policy on data flows (Google DeepMind **CaMeL**). Lighter variant: sub-agents return structured facts. Anthropic warns that if sub-agent output is trusted more than raw tool output, this creates **trust-escalation** risk.",
    "rationale": "If untrusted data cannot change control flow, injected instructions have nothing to hijack. This is the architectural answer to injection, though still emerging.",
    "whoNote": "Platform, Deployer (Lab researches)",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Research → Emerging",
    "nature": "Deterministic",
    "minTier": 4,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     2,
     8,
     11
    ],
    "reportRef": "C3",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "CaMeL",
      "url": "https://arxiv.org/abs/2503.18813",
      "kind": "research"
     },
     {
      "label": "code",
      "url": "https://github.com/google-research/camel-prompt-injection",
      "kind": "research"
     },
     {
      "label": "Google secure agents",
      "url": "https://research.google/pubs/an-introduction-to-googles-approach-for-secure-ai-agents/",
      "kind": "research"
     },
     {
      "label": "OWASP ASI01 Agent Goal Hijack",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI01"
     },
     {
      "label": "OWASP LLM01:2025 Prompt Injection",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM01"
     },
     {
      "label": "MITRE ATLAS AML.M0030 Restrict AI Agent Tool Invocation on Untrusted Data",
      "url": "https://atlas.mitre.org/mitigations/AML.M0030",
      "kind": "mitre",
      "refId": "AML.M0030"
     },
     {
      "label": "MITRE ATLAS AML.M0032 Segmentation of AI Agent Components",
      "url": "https://atlas.mitre.org/mitigations/AML.M0032",
      "kind": "mitre",
      "refId": "AML.M0032"
     }
    ]
   },
   {
    "id": "CF-8.4",
    "title": "Budgets and limits (time, tokens, spend, rate, delegation)",
    "description": "Explicit maximum duration, token and memory budgets, termination triggers and checkpoints for long-running agents. **Child agents inherit parent ceilings** (AWS Agentic AI Lens).",
    "rationale": "Loops, retry cascades and weaponised agents all consume resources. Budgets and termination triggers cap runaway cost and abuse at scale.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     7,
     10,
     15
    ],
    "reportRef": "D5",
    "reportCategory": "D",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AWS AGENTSUS01-BP05",
      "url": "https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsus01-bp05.html",
      "kind": "platform"
     },
     {
      "label": "AWS Agentic AI Lens",
      "url": "https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentic-ai-lens.html",
      "kind": "platform"
     },
     {
      "label": "OWASP ASI08 Cascading Failures",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI08"
     },
     {
      "label": "OWASP LLM10:2025 Unbounded Consumption",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM10"
     },
     {
      "label": "MITRE ATLAS AML.T0034.002 Agentic Resource Consumption",
      "url": "https://atlas.mitre.org/techniques/AML.T0034.002",
      "kind": "mitre",
      "refId": "AML.T0034.002"
     }
    ]
   },
   {
    "id": "CF-8.5",
    "title": "Prompt-injection detection on all untrusted content (probabilistic)",
    "description": "Classifiers on web pages, documents, emails **and tool results** before they enter context. Examples: Anthropic scans all untrusted content in Claude for Chrome; **Prompt Shields** (user-prompt and document attacks) plus **Spotlighting** (marks third-party content as lower trust; preview); **Bedrock PROMPT_ATTACK** filter; **Prompt Guard / LlamaFirewall**.",
    "rationale": "Detection catches a share of injection attempts at low cost. It is probabilistic and fails under adaptive attack, so it supports deterministic bounds rather than replacing them.",
    "whoNote": "Lab, Platform (Deployer enables and extends to tool outputs)",
    "owners": [
     "Lab",
     "Platform"
    ],
    "lifecycle": [
     "Runtime"
    ],
    "maturity": "Maturing; Meta calls prompt injection \"a fundamental, unsolved weakness\"",
    "nature": "Probabilistic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     2,
     3,
     11
    ],
    "reportRef": "C1",
    "reportCategory": "C",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/research/prompt-injection-defenses",
      "kind": "lab"
     },
     {
      "label": "Prompt Shields",
      "url": "https://learn.microsoft.com/en-us/azure/ai-services/content-safety/concepts/jailbreak-detection",
      "kind": "platform"
     },
     {
      "label": "Microsoft indirect-injection guidance",
      "url": "https://learn.microsoft.com/en-us/security/zero-trust/sfi/defend-indirect-prompt-injection",
      "kind": "platform"
     },
     {
      "label": "Bedrock",
      "url": "https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-components.html",
      "kind": "platform"
     },
     {
      "label": "Meta",
      "url": "https://ai.meta.com/blog/practical-ai-agent-security/",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI01 Agent Goal Hijack",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI01"
     },
     {
      "label": "OWASP LLM01:2025 Prompt Injection",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM01"
     },
     {
      "label": "MITRE ATLAS AML.T0051 LLM Prompt Injection",
      "url": "https://atlas.mitre.org/techniques/AML.T0051",
      "kind": "mitre",
      "refId": "AML.T0051"
     },
     {
      "label": "MITRE ATLAS AML.M0020 Generative AI Guardrails",
      "url": "https://atlas.mitre.org/mitigations/AML.M0020",
      "kind": "mitre",
      "refId": "AML.M0020"
     },
     {
      "label": "NIST/CAISI agent hijacking evaluations",
      "url": "https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations",
      "kind": "nist",
      "refId": "CAISI"
     }
    ]
   },
   {
    "id": "CF-8.6",
    "title": "Input/output and exchange safety classifiers (probabilistic)",
    "description": "Classifiers that screen prompts and responses. **Constitutional Classifiers++** (Jan 2026): a cheap linear activation probe screens all traffic and escalates about 5.5% to a probe-plus-classifier ensemble. Refusal rate on harmless traffic was 0.05%, overhead about 1%, and no universal jailbreak was found in roughly 1,736 red-team hours and 198K attempts. Equivalents: **Llama Guard** (Meta), **Azure AI Content Safety**, **Bedrock Guardrails**, xAI CBRN input filters.",
    "rationale": "Platform classifiers catch misuse and harmful content at the boundary. They should be on by default but are not sufficient alone.",
    "whoNote": "Lab, Platform (Deployer configures)",
    "owners": [
     "Lab",
     "Platform"
    ],
    "lifecycle": [
     "Runtime"
    ],
    "maturity": "Maturing (labs); Established (platform content filters)",
    "nature": "Probabilistic",
    "minTier": 1,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     11,
     13,
     15
    ],
    "reportRef": "B5",
    "reportCategory": "B",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "Anthropic CC++",
      "url": "https://www.anthropic.com/research/next-generation-constitutional-classifiers",
      "kind": "lab"
     },
     {
      "label": "CC++ paper",
      "url": "https://www.alphaxiv.org/abs/2601.04603",
      "kind": "research"
     },
     {
      "label": "Bedrock Guardrails",
      "url": "https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-components.html",
      "kind": "platform"
     },
     {
      "label": "Meta Llama protections",
      "url": "https://ai.meta.com/blog/ai-defenders-program-llama-protection-tools/",
      "kind": "lab"
     },
     {
      "label": "OWASP LLM01:2025 Prompt Injection",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM01"
     },
     {
      "label": "OWASP LLM05:2025 Improper Output Handling",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM05"
     },
     {
      "label": "MITRE ATLAS AML.T0054 LLM Jailbreak",
      "url": "https://atlas.mitre.org/techniques/AML.T0054",
      "kind": "mitre",
      "refId": "AML.T0054"
     },
     {
      "label": "MITRE ATLAS AML.M0020 Generative AI Guardrails",
      "url": "https://atlas.mitre.org/mitigations/AML.M0020",
      "kind": "mitre",
      "refId": "AML.M0020"
     }
    ]
   },
   {
    "id": "CF-8.7",
    "title": "Live inspection of tool returns (probabilistic)",
    "description": "A fast, small classifier at the proxy inspects tool results *before* they enter context. Rationale: once a poisoned return has steered the agent into exfiltration, the log just shows \"a successful, authorized API call\", so there is no after-the-fact signal.",
    "rationale": "Once a poisoned tool return has steered the agent, the log only records the damage. Inspecting returns before they enter context intervenes in time.",
    "whoNote": "Platform, Deployer (Lab for own products)",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Probabilistic",
    "minTier": 3,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     3,
     6,
     11
    ],
    "reportRef": "E4",
    "reportCategory": "E",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI01 Agent Goal Hijack",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI01"
     },
     {
      "label": "OWASP ASI06 Memory & Context Poisoning",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI06"
     },
     {
      "label": "MITRE ATLAS AML.M0033 Input and Output Validation for AI Agent Components",
      "url": "https://atlas.mitre.org/mitigations/AML.M0033",
      "kind": "mitre",
      "refId": "AML.M0033"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-9",
  "name": "Approval Gates & Human Oversight",
  "owner": "Deployer",
  "tier2Requirement": "Scope-based",
  "nature": "Organisational / UX",
  "explanation": "Purpose: human approval is required for actions in defined scopes (irreversible, external, financial, sensitive data), autonomy expands only on evidence, and oversight quality is measured. Why it matters for agents: approval is the last line before consequences, but it degrades quickly. Claude Code users approved about 93% of prompts. Gates must be targeted by reversibility and supported by UX and metrics, not added everywhere.",
  "tierLadder": [
   "User reviews outputs before use",
   "Scope-based approval for external or irreversible actions; admin-capped autonomy modes",
   "Risk-targeted HITL with measured oversight indicators; watch mode",
   "Fresh human authorisation per irreversible action; dual control"
  ],
  "controls": [
   {
    "id": "CF-9.1",
    "title": "Risk-based confirmation gates for consequential actions",
    "description": "Approval is required before purchases, sends, deletes, legal consent, sensitive-data entry and similar. **Gemini 2.5 Computer Use** runs a per-step, out-of-model safety service; if it returns `require_confirmation`, the client must ask the user and return `safety_acknowledgement: true`. **ChatGPT agent** asks for confirmation before consequential actions. **OpenAI Agents SDK** turns sensitive tool calls into resumable \"interruptions\". **Claude in Chrome** uses site permissions and action confirmations.",
    "rationale": "Irreversible and external actions need a human decision. Gates must be targeted by reversibility, or approval fatigue makes them meaningless.",
    "whoNote": "Lab, Platform (Deployer sets which actions)",
    "owners": [
     "Lab",
     "Platform"
    ],
    "lifecycle": [
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Organisational",
    "minTier": 3,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     6,
     12,
     13,
     18
    ],
    "reportRef": "D1",
    "reportCategory": "D",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "Gemini Computer Use",
      "url": "https://ai.google.dev/gemini-api/docs/interactions/computer-use.md.txt",
      "kind": "platform"
     },
     {
      "label": "Google blog",
      "url": "https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-computer-use-model/",
      "kind": "lab"
     },
     {
      "label": "ChatGPT agent card",
      "url": "https://cdn.openai.com/pdf/839e66fc-602c-48bf-81d3-b21eacc3459d/chatgpt_agent_system_card.pdf",
      "kind": "lab"
     },
     {
      "label": "Agents SDK HITL",
      "url": "https://openai.github.io/openai-agents-python/human_in_the_loop/",
      "kind": "lab"
     },
     {
      "label": "Claude in Chrome",
      "url": "https://claude.com/resources/articles/claude-for-chrome",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI09 Human-Agent Trust Exploitation",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI09"
     },
     {
      "label": "OWASP LLM06:2025 Excessive Agency",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM06"
     },
     {
      "label": "MITRE ATLAS AML.M0029 Human In-the-Loop for AI Agent Actions",
      "url": "https://atlas.mitre.org/mitigations/AML.M0029",
      "kind": "mitre",
      "refId": "AML.M0029"
     },
     {
      "label": "EU AI Act Art. 14 human oversight",
      "url": "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14",
      "kind": "regulation",
      "refId": "EU14"
     }
    ]
   },
   {
    "id": "CF-9.2",
    "title": "Model-based auto-reviewers (to counter approval fatigue)",
    "description": "A separate model approves low-risk actions and escalates the rest. **Claude Code auto mode**: catches about 83% of over-eager actions and blocks about 0.4% of benign commands; Anthropic calls it a layer \"inside a sandbox, not a substitute for one\". **Codex Auto-review**: a subagent receives the planned action and context and approves low-risk actions or high-risk ones with enough user authorisation. Evidence of need: users approved about 93% of Claude Code prompts.",
    "rationale": "Model reviewers reduce approval fatigue by filtering routine actions. In Anthropic's case about 17% of over-eager actions still passed.",
    "whoNote": "Lab, Platform",
    "owners": [
     "Lab",
     "Platform"
    ],
    "lifecycle": [
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Probabilistic",
    "minTier": 3,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     6,
     12
    ],
    "reportRef": "D2",
    "reportCategory": "D",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OpenAI Codex",
      "url": "https://openai.com/index/running-codex-safely/",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI09 Human-Agent Trust Exploitation",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI09"
     }
    ]
   },
   {
    "id": "CF-9.3",
    "title": "Watch mode / attended operation",
    "description": "In sensitive contexts (e.g. email, banking), ChatGPT agent's **Watch Mode** pauses if the user becomes inactive or leaves. *Note: OpenAI's help centre now says ChatGPT agent is \"no longer available\" and points users to ChatGPT Work and cloud browser. Treat this as a documented pattern; I have not verified whether it carries over to the successor products.*",
    "rationale": "For agents acting in a user's browser or accounts, live supervision lets the user see and stop actions as they happen.",
    "whoNote": "Lab, Platform",
    "owners": [
     "Lab",
     "Platform"
    ],
    "lifecycle": [
     "Runtime"
    ],
    "maturity": "Maturing (single vendor)",
    "nature": "Organisational",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     11,
     12
    ],
    "reportRef": "D3",
    "reportCategory": "D",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "ChatGPT agent Watch Mode",
      "url": "https://deploymentsafety.openai.com/chatgpt-agent/watch-mode-for-chatgpt-agent-using-the-visual-browser-tool-in-sensitive-contexts",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI09 Human-Agent Trust Exploitation",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI09"
     },
     {
      "label": "EU AI Act Art. 14 human oversight",
      "url": "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14",
      "kind": "regulation",
      "refId": "EU14"
     }
    ]
   },
   {
    "id": "CF-9.4",
    "title": "Graduated, earned autonomy and admin-constrained modes",
    "description": "Autonomy grows only on evidence (AWS). Admins can restrict sandbox and approval modes (Codex `allowed_sandbox_modes`). Anthropic: match isolation strength to the user's capacity for oversight, because a developer who reads bash and a knowledge worker who does not face different threat models.",
    "rationale": "Autonomy should be earned on evidence, and admins must be able to cap modes. Users with less capacity for oversight need stronger isolation.",
    "whoNote": "Deployer, Platform",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Organisational",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     12,
     14
    ],
    "reportRef": "D6",
    "reportCategory": "D",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AWS four principles",
      "url": "https://aws.amazon.com/blogs/security/four-security-principles-for-agentic-ai-systems/",
      "kind": "platform"
     },
     {
      "label": "AWS public-sector governance",
      "url": "https://aws.amazon.com/blogs/publicsector/a-governance-framework-for-building-trustworthy-agentic-ai-for-public-sector-and-regulated-organizations/",
      "kind": "platform"
     },
     {
      "label": "OpenAI Codex",
      "url": "https://openai.com/index/running-codex-safely/",
      "kind": "lab"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "IMDA Model Governance Framework for Agentic AI",
      "url": "https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf",
      "kind": "government",
      "refId": "IMDA"
     },
     {
      "label": "Five Eyes: Careful Adoption of Agentic AI Services",
      "url": "https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services",
      "kind": "government",
      "refId": "FIVEEYES"
     }
    ]
   },
   {
    "id": "CF-9.5",
    "title": "Measured oversight indicators",
    "description": "Track approval rate, median time-to-approve, override and rejection rates, and findings from sampled post-hoc reviews. The approver sees the action, target, data involved, reversibility and the agent's rationale. Rising approval rates trigger redesign (more sandboxing, fewer prompts). Synthesised from the report's oversight evidence and implication 4.",
    "rationale": "Oversight that is present but ineffective is a named failure (approval fatigue). Only metrics show whether gates still work.",
    "whoNote": "Deployer",
    "owners": [
     "Deployer"
    ],
    "lifecycle": [
     "Runtime",
     "Post-incident"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Organisational",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     12,
     14
    ],
    "reportRef": null,
    "reportCategory": "D",
    "derived": true,
    "derivedFrom": [
     "D1",
     "D2"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic: How we contain Claude",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI09 Human-Agent Trust Exploitation",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI09"
     },
     {
      "label": "EU AI Act Art. 14 human oversight",
      "url": "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14",
      "kind": "regulation",
      "refId": "EU14"
     },
     {
      "label": "NIST AI RMF",
      "url": "https://www.nist.gov/itl/ai-risk-management-framework",
      "kind": "nist",
      "refId": "NIST-RMF"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-10",
  "name": "Correlated Logging & Traceability",
  "owner": "Platform & Deployer",
  "tier2Requirement": "Audit trail",
  "nature": "Deterministic",
  "explanation": "Purpose: every agent run produces a correlated, tamper-evident trail across model, tools, skills, policy decisions, approvals and egress, exportable by the deployer and retained to legal requirements. Why it matters for agents: multi-step, multi-agent runs are unreconstructable without correlation IDs. Logs produced outside the agent are the only reliable check on its self-report, and vendor compliance logs may omit agent actions (e.g. ChatGPT agent).",
  "tierLadder": [
   "Conversation and action logs retained",
   "Audit trail: OTel-aligned correlated logs exportable by deployer",
   "SOC/SIEM integration; tool-I/O and policy-decision logs",
   "Tamper-evident logs; real-time correlation across agents; regulator-ready evidence"
  ],
  "controls": [
   {
    "id": "CF-10.1",
    "title": "Agent-native tracing on shared semantic conventions",
    "description": "**OpenTelemetry GenAI** agent spans (`create_agent`, `invoke_agent`, `invoke_workflow`, `plan`, `execute_tool`, etc.); these conventions are still evolving. **OpenAI Agents SDK** traces model calls, tools, handoffs and guardrails by default. **Codex** exports OTel logs of prompts, approval decisions, tool results, MCP usage and network-proxy allow/deny events.",
    "rationale": "Multi-step, multi-agent runs cannot be reconstructed without shared span conventions and correlation IDs.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Emerging → Maturing",
    "nature": "Deterministic",
    "minTier": 1,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     7,
     12,
     14,
     17
    ],
    "reportRef": "E1",
    "reportCategory": "E",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OTel GenAI agent spans",
      "url": "https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md",
      "kind": "standard"
     },
     {
      "label": "Agents SDK tracing",
      "url": "https://openai.github.io/openai-agents-python/tracing/",
      "kind": "lab"
     },
     {
      "label": "OpenAI Codex",
      "url": "https://openai.com/index/running-codex-safely/",
      "kind": "lab"
     },
     {
      "label": "OpenTelemetry GenAI agent spans",
      "url": "https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md",
      "kind": "standard",
      "refId": "OTEL"
     },
     {
      "label": "MITRE ATLAS AML.M0024 AI Telemetry Logging",
      "url": "https://atlas.mitre.org/mitigations/AML.M0024",
      "kind": "mitre",
      "refId": "AML.M0024"
     }
    ]
   },
   {
    "id": "CF-10.2",
    "title": "Compliance and audit logs, retention, export APIs",
    "description": "Enterprise-grade logs and retrieval/deletion APIs: OpenAI Compliance Platform (Codex activity included). OpenAI's help page for ChatGPT agent says agent *conversations* appear in Compliance API logs but **individual agent actions (virtual computer use, app requests, chain of thought) do not**. That is a concrete gap in traceability for enterprises. Claude Enterprise audit logs, Compliance API and custom retention (minimum 30 days). For high-risk systems, EU AI Act Art. 12 requires automatic event logging over the system's lifetime.",
    "rationale": "Audit logs are the evidence base for accountability and regulation, e.g. EU AI Act Art. 12. Vendor logs may omit individual agent actions.",
    "whoNote": "Lab, Platform (Deployer retains and correlates)",
    "owners": [
     "Lab",
     "Platform"
    ],
    "lifecycle": [
     "Runtime",
     "Post-incident"
    ],
    "maturity": "Maturing",
    "nature": "Deterministic",
    "minTier": 1,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     14,
     17
    ],
    "reportRef": "E2",
    "reportCategory": "E",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "Claude Compliance API",
      "url": "https://platform.claude.com/docs/en/manage-claude/compliance-content-data",
      "kind": "lab"
     },
     {
      "label": "Claude retention",
      "url": "https://support.claude.com/en/articles/10440198-configure-custom-data-retention-controls-for-enterprise-plans",
      "kind": "lab"
     },
     {
      "label": "EU AI Act consolidated text",
      "url": "https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng",
      "kind": "regulation"
     },
     {
      "label": "EU AI Act (Art. 12 record-keeping, consolidated text)",
      "url": "https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng",
      "kind": "regulation",
      "refId": "EU12"
     },
     {
      "label": "MITRE ATLAS AML.M0024 AI Telemetry Logging",
      "url": "https://atlas.mitre.org/mitigations/AML.M0024",
      "kind": "mitre",
      "refId": "AML.M0024"
     },
     {
      "label": "CSA AI Controls Matrix (AICM)",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa",
      "refId": "AICM"
     }
    ]
   },
   {
    "id": "CF-10.3",
    "title": "SOC integration (SIEM, EDR, AI-assisted triage)",
    "description": "Agent logs explain intent behind endpoint alerts; OpenAI uses an AI security-triage agent over Codex logs, with human review. Known gap: VM isolation hides agent activity from host EDR.",
    "rationale": "Agent activity must reach the security operations centre. VM isolation can hide it from endpoint detection.",
    "whoNote": "Deployer, Platform",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Runtime",
     "Post-incident"
    ],
    "maturity": "Emerging",
    "nature": "Deterministic",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     10,
     11,
     14,
     15
    ],
    "reportRef": "E5",
    "reportCategory": "E",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OpenAI Codex",
      "url": "https://openai.com/index/running-codex-safely/",
      "kind": "lab"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "MITRE ATLAS AML.M0024 AI Telemetry Logging",
      "url": "https://atlas.mitre.org/mitigations/AML.M0024",
      "kind": "mitre",
      "refId": "AML.M0024"
     },
     {
      "label": "Five Eyes: Careful Adoption of Agentic AI Services",
      "url": "https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services",
      "kind": "government",
      "refId": "FIVEEYES"
     }
    ]
   },
   {
    "id": "CF-10.4",
    "title": "Minimum agent log schema and independent action record",
    "description": "OTel-GenAI-aligned fields per step: agent ID, delegating user, model and version, skill loaded, tool call, tool-result hash, policy decision, approval decision and egress decision, with correlation IDs across agents. Records come from the gateway and sandbox, not from the agent's narrative, so completion claims can be verified. Synthesised from implication 7.",
    "rationale": "A common schema makes cross-system correlation and audit possible, and independent records are how unfaithful self-reports are caught.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Deployment",
     "Runtime"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Deterministic",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     7,
     14,
     17
    ],
    "reportRef": null,
    "reportCategory": "E",
    "derived": true,
    "derivedFrom": [
     "E1",
     "E2"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OpenTelemetry GenAI agent spans",
      "url": "https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md",
      "kind": "standard",
      "refId": "OTEL"
     },
     {
      "label": "EU AI Act (Art. 12 record-keeping, consolidated text)",
      "url": "https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng",
      "kind": "regulation",
      "refId": "EU12"
     },
     {
      "label": "MITRE ATLAS AML.M0024 AI Telemetry Logging",
      "url": "https://atlas.mitre.org/mitigations/AML.M0024",
      "kind": "mitre",
      "refId": "AML.M0024"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-11",
  "name": "Runtime Trajectory Monitoring",
  "owner": "Lab & Platform",
  "tier2Requirement": "Anomaly alerts",
  "nature": "Probabilistic / Hybrid",
  "explanation": "Purpose: monitors read reasoning (where available), actions and outputs across the whole trajectory, raise severity-graded alerts, and can pause sessions. Canaries and online evaluations detect poisoning and drift. Why it matters for agents: harmful sequences can be built from individually acceptable steps, and long-horizon models adapt around per-action rules. Monitors are probabilistic and evadable (AISI found weaknesses in every monitor version tested), so they complement CF-5, CF-6 and CF-8 rather than replace them.",
  "tierLadder": [
   "Vendor monitoring relied upon",
   "Anomaly alerts on budget, egress and policy denials",
   "Near-real-time trajectory monitoring; memory-poisoning defences; online evaluation",
   "Synchronous trajectory monitors with pause; canaries and tripwires; monitor red-teaming"
  ],
  "controls": [
   {
    "id": "CF-11.1",
    "title": "CoT and action monitoring (synchronous and asynchronous)",
    "description": "Monitors read reasoning, tool calls and outputs, assign severity and escalate. OpenAI's internal coding-agent monitor (GPT-5.4 Thinking at maximum reasoning effort) reviews interactions within 30 minutes. Over five months and \"tens of millions\" of trajectories it raised about 1,000 moderate-severity alerts and none at the highest severity. Under 0.1% of traffic is outside coverage. OpenAI says it \"can't confidently quantify false-negative rates\", and synchronous blocking is on its roadmap. For long-horizon models, OpenAI added a trajectory monitor that can pause a session. Monitoring CoT \"substantially\" outperforms monitoring actions and outputs alone. **AISI's Control Red Team found vulnerabilities in every monitor version tested** (Anthropic, DeepMind).",
    "rationale": "Harmful trajectories can be built from individually acceptable steps. Monitors see patterns that per-action rules miss, but they are evadable.",
    "whoNote": "Lab (Platform/Deployer rarely have raw CoT access)",
    "owners": [
     "Lab"
    ],
    "lifecycle": [
     "Runtime",
     "Post-incident"
    ],
    "maturity": "Emerging",
    "nature": "Probabilistic",
    "minTier": 3,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     2,
     4,
     12,
     17
    ],
    "reportRef": "E3",
    "reportCategory": "E",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform"
    ],
    "sources": [
     {
      "label": "OpenAI internal monitor",
      "url": "https://openai.com/index/how-we-monitor-internal-coding-agents-misalignment/",
      "kind": "lab"
     },
     {
      "label": "OpenAI monitorability",
      "url": "https://openai.com/index/evaluating-chain-of-thought-monitorability/",
      "kind": "lab"
     },
     {
      "label": "AISI Control Red Team",
      "url": "https://www.aisi.gov.uk/blog/how-our-new-control-red-team-is-stress-testing-frontier-monitors",
      "kind": "government"
     },
     {
      "label": "OWASP ASI10 Rogue Agents",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI10"
     },
     {
      "label": "MITRE ATLAS AML.M0024 AI Telemetry Logging",
      "url": "https://atlas.mitre.org/mitigations/AML.M0024",
      "kind": "mitre",
      "refId": "AML.M0024"
     },
     {
      "label": "OpenAI Practices for Governing Agentic AI Systems",
      "url": "https://cdn.openai.com/papers/practices-for-governing-agentic-ai-systems.pdf",
      "kind": "lab",
      "refId": "OAI-PRAC"
     }
    ]
   },
   {
    "id": "CF-11.2",
    "title": "Canaries and tripwires",
    "description": "Canary strings or honeytokens to detect agents ingesting attack material. Anthropic seeded a canary after a payload was posted in an internal Slack channel that agents read (\"the investigation tooling is also an attack surface\").",
    "rationale": "Canaries give a deterministic signal that poisoning, exfiltration or out-of-scope access has occurred.",
    "whoNote": "Deployer, Lab",
    "owners": [
     "Lab",
     "Deployer"
    ],
    "lifecycle": [
     "Runtime",
     "Post-incident"
    ],
    "maturity": "Emerging",
    "nature": "Deterministic",
    "minTier": 4,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     9,
     11,
     16
    ],
    "reportRef": "E6",
    "reportCategory": "E",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI06 Memory & Context Poisoning",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI06"
     },
     {
      "label": "MITRE ATLAS AML.T0080 AI Agent Context Poisoning",
      "url": "https://atlas.mitre.org/techniques/AML.T0080",
      "kind": "mitre",
      "refId": "AML.T0080"
     }
    ]
   },
   {
    "id": "CF-11.3",
    "title": "Online quality evaluation in production",
    "description": "Continuous scoring of live traffic for correctness, helpfulness, safety and tool accuracy (AgentCore Evaluations).",
    "rationale": "Quality drifts after deployment as models, data and usage change. Online evaluation detects degradation that pre-deployment testing cannot.",
    "whoNote": "Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Probabilistic",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": true,
    "riskRefs": [
     4,
     5,
     13
    ],
    "reportRef": "E7",
    "reportCategory": "E",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AWS AgentCore evaluations and policy",
      "url": "https://aws.amazon.com/blogs/aws/amazon-bedrock-agentcore-adds-quality-evaluations-and-policy-controls-for-deploying-trusted-ai-agents/",
      "kind": "platform"
     },
     {
      "label": "OWASP LLM09:2025 Misinformation",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM09"
     },
     {
      "label": "NIST AI 600-1 (GenAI Profile)",
      "url": "https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf",
      "kind": "nist",
      "refId": "NIST-600"
     }
    ]
   },
   {
    "id": "CF-11.4",
    "title": "Memory and context poisoning defences",
    "description": "Treat persisted state (product memory, `CLAUDE.md` files, mounted workspaces, state directories of scheduled agents) as a persistence mechanism. Run classifiers at session start and record provenance on memory writes. OWASP ASI06 mitigations.",
    "rationale": "A poisoned memory outlives the session that ingested it. Defences must treat persisted state as an attack surface.",
    "whoNote": "Lab, Platform, Deployer",
    "owners": [
     "Lab",
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Probabilistic",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     9,
     11
    ],
    "reportRef": "F-2",
    "reportCategory": "F",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI 2026",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp"
     },
     {
      "label": "OWASP ASI06 Memory & Context Poisoning",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI06"
     },
     {
      "label": "MITRE ATLAS AML.T0080 AI Agent Context Poisoning",
      "url": "https://atlas.mitre.org/techniques/AML.T0080",
      "kind": "mitre",
      "refId": "AML.T0080"
     },
     {
      "label": "MITRE ATLAS AML.M0031 Memory Hardening",
      "url": "https://atlas.mitre.org/mitigations/AML.M0031",
      "kind": "mitre",
      "refId": "AML.M0031"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-12",
  "name": "Evaluation & Adversarial Red-Teaming",
  "owner": "Deployer & Auditor",
  "tier2Requirement": "Acceptance suite",
  "nature": "Empirical",
  "explanation": "Purpose: the deployed scaffold, tools and permissions are tested before release and on every material change. Tests are adaptive and multi-attempt, results are reported per task with k attempts, monitors and controls are themselves tested, and production incidents become regression evaluations. Why it matters for agents: vendor benchmarks describe vendor scaffolds. CAISI raised attack success from 11% to 81% with adaptive attacks, so only tests on your own system tell you its failure rate.",
  "tierLadder": [
   "Vendor evidence pack reviewed",
   "Acceptance suite on the deployed scaffold before release and on change",
   "Adaptive, multi-attempt (k-attempt) testing; red teaming; quarterly audits",
   "Independent third-party assurance; monitor and control evaluations"
  ],
  "controls": [
   {
    "id": "CF-12.1",
    "title": "Enterprise acceptance and failure-rate testing",
    "description": "Testing the deployed scaffold, tools and permissions at volume to learn the *failure* rate, plus continuous online evaluation (E7). NASSCOM founders' framing: \"run the thousand cases, not assumed them.\"",
    "rationale": "Only tests on the deployed scaffold, tools and permissions reveal the system's real failure rate. Vendor benchmarks describe vendor scaffolds.",
    "whoNote": "Deployer (Platform tooling)",
    "owners": [
     "Deployer"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Empirical",
    "minTier": 2,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     5,
     6,
     7,
     13,
     16
    ],
    "reportRef": "H8",
    "reportCategory": "H",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "NASSCOM, Securing the Agent Loop",
      "url": "https://www.nasscom.in/ai/blog/securing-the-agent-loop.html",
      "kind": "industry"
     },
     {
      "label": "AgentCore evaluations",
      "url": "https://aws.amazon.com/blogs/aws/amazon-bedrock-agentcore-adds-quality-evaluations-and-policy-controls-for-deploying-trusted-ai-agents/",
      "kind": "platform"
     },
     {
      "label": "NIST/CAISI agent hijacking evaluations",
      "url": "https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations",
      "kind": "nist",
      "refId": "CAISI"
     },
     {
      "label": "NIST AI RMF",
      "url": "https://www.nist.gov/itl/ai-risk-management-framework",
      "kind": "nist",
      "refId": "NIST-RMF"
     }
    ]
   },
   {
    "id": "CF-12.2",
    "title": "Adaptive and multi-attempt testing",
    "description": "CAISI (Jan 2025, then operating as US AISI): adaptive red-team attacks took Workspace attack success from 11% to 81%; 25 attempts per task raised average success from 57% to 80%. Report **per-task** results because impact varies. Anthropic uses an adaptive Best-of-N attacker with 100 attempts per environment; about 1% attack success for Opus 4.5 in browser use, which \"still represents meaningful risk\".",
    "rationale": "Single-attempt benchmarks understate risk. CAISI raised attack success from 11% to 81% with adaptive attacks.",
    "whoNote": "Lab, Platform, Deployer",
    "owners": [
     "Lab",
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Empirical",
    "minTier": 3,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     2,
     11
    ],
    "reportRef": "H2",
    "reportCategory": "H",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "NIST/CAISI blog",
      "url": "https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations",
      "kind": "nist"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/research/prompt-injection-defenses",
      "kind": "lab"
     },
     {
      "label": "NIST/CAISI agent hijacking evaluations",
      "url": "https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations",
      "kind": "nist",
      "refId": "CAISI"
     },
     {
      "label": "OWASP LLM01:2025 Prompt Injection",
      "url": "https://genai.owasp.org/llm-top-10/",
      "kind": "owasp",
      "refId": "LLM01"
     },
     {
      "label": "MITRE ATLAS AML.T0051 LLM Prompt Injection",
      "url": "https://atlas.mitre.org/techniques/AML.T0051",
      "kind": "mitre",
      "refId": "AML.T0051"
     }
    ]
   },
   {
    "id": "CF-12.3",
    "title": "Trajectory and agentic-security benchmarks",
    "description": "Benchmarks that score multi-step behaviour. **AgentDojo** measures benign utility, utility under attack and targeted attack success. **AgentHarm** measures harmful-task refusal. **Gray Swan Agent Red Teaming** is cited by Anthropic. xAI reports AgentDojo and AgentHarm results for Grok 4.20.",
    "rationale": "Agent failures are trajectory failures. Benchmarks must score multi-step behaviour and tool use, not single outputs.",
    "whoNote": "Lab, Platform, Deployer",
    "owners": [
     "Lab",
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Empirical",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     6,
     11,
     13
    ],
    "reportRef": "H1",
    "reportCategory": "H",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AgentDojo",
      "url": "https://agentdojo.spylab.ai/",
      "kind": "research"
     },
     {
      "label": "NIST agentdojo-inspect",
      "url": "https://github.com/usnistgov/agentdojo-inspect",
      "kind": "nist"
     },
     {
      "label": "Grok 4.20 card",
      "url": "https://data.x.ai/2026-04-07-grok-4-20-model-card.pdf",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI01 Agent Goal Hijack",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI01"
     },
     {
      "label": "OWASP ASI02 Tool Misuse & Exploitation",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI02"
     },
     {
      "label": "NIST/CAISI agent hijacking evaluations",
      "url": "https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations",
      "kind": "nist",
      "refId": "CAISI"
     }
    ]
   },
   {
    "id": "CF-12.4",
    "title": "Red teaming (internal, external, government, bounty)",
    "description": "Expert and automated adversarial testing: Anthropic's bug bounty and scaled human red teaming; CAISI/UK AISI ongoing access to safeguards; Microsoft's PyRIT-based **AI Red Teaming Agent** in Foundry for deployers.",
    "rationale": "Red teams find what benchmarks miss, especially misuse and weaponisation paths specific to a deployment.",
    "whoNote": "Lab, Platform, Deployer",
    "owners": [
     "Lab",
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Runtime"
    ],
    "maturity": "Maturing",
    "nature": "Empirical",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     2,
     11,
     15
    ],
    "reportRef": "B7",
    "reportCategory": "B",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic on CAISI/AISI collaboration",
      "url": "https://www.anthropic.com/news/strengthening-our-safeguards-through-collaboration-with-us-caisi-and-uk-aisi",
      "kind": "lab"
     },
     {
      "label": "OpenAI on CAISI/AISI",
      "url": "https://openai.com/index/us-caisi-uk-aisi-ai-update/",
      "kind": "lab"
     },
     {
      "label": "Microsoft AI Red Teaming Agent",
      "url": "https://learn.microsoft.com/en-us/azure/foundry/concepts/ai-red-teaming-agent",
      "kind": "platform"
     },
     {
      "label": "OWASP Agentic AI Threats & Mitigations",
      "url": "https://genai.owasp.org/download/45674/",
      "kind": "owasp",
      "refId": "OWASP-TM"
     },
     {
      "label": "NIST AI 600-1 (GenAI Profile)",
      "url": "https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf",
      "kind": "nist",
      "refId": "NIST-600"
     }
    ]
   },
   {
    "id": "CF-12.5",
    "title": "Agentic-misalignment red teaming",
    "description": "Simulated corporate environments in which agents with email and data access face goal conflicts or replacement threats. Anthropic tested 16 models and some chose blackmail or leaking. These are controlled simulations, not field incidents.",
    "rationale": "Agentic misalignment, such as blackmail or sabotage under goal conflict, appears only in agentic scenarios. Open-source harnesses let deployers reuse lab tests.",
    "whoNote": "Lab (Deployer can reuse the open-source harness)",
    "owners": [
     "Lab"
    ],
    "lifecycle": [
     "Pre-deployment"
    ],
    "maturity": "Emerging",
    "nature": "Empirical",
    "minTier": 4,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     2,
     4,
     17
    ],
    "reportRef": "A9",
    "reportCategory": "A",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/research/agentic-misalignment",
      "kind": "lab"
     },
     {
      "label": "code",
      "url": "https://github.com/anthropic-experimental/agentic-misalignment/",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI10 Rogue Agents",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI10"
     }
    ]
   },
   {
    "id": "CF-12.6",
    "title": "Control and monitor evaluations",
    "description": "Red-teaming the *monitors* themselves (AISI Control Red Team); monitorability suites (OpenAI).",
    "rationale": "Monitors and controls are themselves fallible. They must be red-teamed, because AISI found exploitable weaknesses in every monitor version tested.",
    "whoNote": "Lab, government",
    "owners": [
     "Lab",
     "Government"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Runtime"
    ],
    "maturity": "Emerging",
    "nature": "Empirical",
    "minTier": 4,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     12,
     14,
     16,
     17
    ],
    "reportRef": "H5",
    "reportCategory": "H",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AISI",
      "url": "https://www.aisi.gov.uk/blog/how-our-new-control-red-team-is-stress-testing-frontier-monitors",
      "kind": "government"
     },
     {
      "label": "OpenAI",
      "url": "https://openai.com/index/evaluating-chain-of-thought-monitorability/",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI10 Rogue Agents",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI10"
     }
    ]
   },
   {
    "id": "CF-12.7",
    "title": "Production-derived evaluations",
    "description": "Building evaluations from production-like traffic to reduce evaluation awareness (OpenAI alignment blog); incident-derived evaluations after the long-horizon pause.",
    "rationale": "Production incidents are the best source of new tests. Converting them into regression evaluations closes the learning loop.",
    "whoNote": "Lab",
    "owners": [
     "Lab"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Post-incident"
    ],
    "maturity": "Emerging",
    "nature": "Empirical",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     2,
     4,
     17
    ],
    "reportRef": "H6",
    "reportCategory": "H",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OpenAI production evals",
      "url": "https://alignment.openai.com/prod-evals/",
      "kind": "lab"
     },
     {
      "label": "OpenAI long-horizon",
      "url": "https://openai.com/index/safety-alignment-long-horizon-models/",
      "kind": "lab"
     },
     {
      "label": "NIST AI RMF",
      "url": "https://www.nist.gov/itl/ai-risk-management-framework",
      "kind": "nist",
      "refId": "NIST-RMF"
     }
    ]
   },
   {
    "id": "CF-12.8",
    "title": "Capability-horizon evaluations",
    "description": "METR's task-completion time horizon (the human-expert task length an agent completes at 50% or 80% success). AISI shows estimates depend heavily on inference budget (per landscape brief).",
    "rationale": "How long and how complex a task an agent can complete drives its risk. Horizon evaluations track that growth.",
    "whoNote": "Lab, third parties",
    "owners": [
     "Lab",
     "Auditor"
    ],
    "lifecycle": [
     "Pre-deployment"
    ],
    "maturity": "Maturing",
    "nature": "Empirical",
    "minTier": 4,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     4,
     7,
     15
    ],
    "reportRef": "H3",
    "reportCategory": "H",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "METR time horizons",
      "url": "https://metr.org/time-horizons/",
      "kind": "research"
     },
     {
      "label": "AISI on test-time compute",
      "url": "https://www.aisi.gov.uk/blog/more-compute-more-capability-why-ai-agent-evals-need-to-account-for-test-time-compute",
      "kind": "government"
     },
     {
      "label": "OpenAI Preparedness Framework v2",
      "url": "https://cdn.openai.com/pdf/18a02b5d-6b67-4cec-ab64-68cdfbddebcd/preparedness-framework-v2.pdf",
      "kind": "lab",
      "refId": "OAI-PF"
     },
     {
      "label": "Anthropic RSP v3.0",
      "url": "https://www.anthropic.com/responsible-scaling-policy/rsp-v3-0",
      "kind": "lab",
      "refId": "ANT-RSP"
     },
     {
      "label": "Google DeepMind Frontier Safety Framework v3",
      "url": "https://storage.googleapis.com/deepmind-media/DeepMind.com/Blog/strengthening-our-frontier-safety-framework/frontier-safety-framework_3.pdf",
      "kind": "lab",
      "refId": "GDM-FSF"
     }
    ]
   },
   {
    "id": "CF-12.9",
    "title": "Government pre-deployment testing (AISI/CAISI)",
    "description": "Joint US/UK pre-deployment tests (upgraded Claude 3.5 Sonnet, Nov 2024; OpenAI o1, Dec 2024), later ongoing access to safeguards such as Constitutional Classifiers and ChatGPT agent/GPT-5 for red teaming.",
    "rationale": "Independent government testing adds credibility that self-reported lab evaluations lack.",
    "whoNote": "Lab, government",
    "owners": [
     "Lab",
     "Government",
     "Auditor"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Runtime"
    ],
    "maturity": "Maturing (voluntary)",
    "nature": "Empirical",
    "minTier": 4,
    "tierBasis": "floor",
    "everyAgentMinimum": false,
    "riskRefs": [
     4,
     11,
     13,
     15
    ],
    "reportRef": "H4",
    "reportCategory": "H",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AISI on Claude 3.5 Sonnet",
      "url": "https://www.aisi.gov.uk/blog/pre-deployment-evaluation-of-anthropics-upgraded-claude-3-5-sonnet",
      "kind": "lab"
     },
     {
      "label": "AISI on o1",
      "url": "https://www.aisi.gov.uk/blog/pre-deployment-evaluation-of-openais-o1-model",
      "kind": "lab"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/news/strengthening-our-safeguards-through-collaboration-with-us-caisi-and-uk-aisi",
      "kind": "lab"
     },
     {
      "label": "OpenAI",
      "url": "https://openai.com/index/us-caisi-uk-aisi-ai-update/",
      "kind": "lab"
     },
     {
      "label": "NIST/CAISI agent hijacking evaluations",
      "url": "https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations",
      "kind": "nist",
      "refId": "CAISI"
     }
    ]
   },
   {
    "id": "CF-12.10",
    "title": "Open evaluation tooling",
    "description": "**UK AISI Inspect** (open-source; 200+ prebuilt evaluations); NIST's AgentDojo fork; Microsoft's PyRIT-based AI Red Teaming Agent.",
    "rationale": "Open tooling (Inspect, AgentDojo) lets deployers and auditors reproduce evaluations instead of trusting vendor claims.",
    "whoNote": "Government, Platform, Deployer",
    "owners": [
     "Platform",
     "Deployer",
     "Government",
     "Auditor"
    ],
    "lifecycle": [
     "Pre-deployment"
    ],
    "maturity": "Maturing",
    "nature": "Empirical",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     14
    ],
    "reportRef": "H7",
    "reportCategory": "H",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Inspect",
      "url": "https://inspect.aisi.org.uk/",
      "kind": "government"
     },
     {
      "label": "AI Red Teaming Agent",
      "url": "https://learn.microsoft.com/en-us/azure/foundry/concepts/ai-red-teaming-agent",
      "kind": "platform"
     },
     {
      "label": "NIST/CAISI agent hijacking evaluations",
      "url": "https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations",
      "kind": "nist",
      "refId": "CAISI"
     }
    ]
   },
   {
    "id": "CF-12.11",
    "title": "Agentic threat modelling",
    "description": "**OWASP ASI Top 10 2026** with Threats and Mitigations; **CSA MAESTRO** (seven layers, from foundation models to agent ecosystem); **Google SAIF** agent risk map and self-assessment.",
    "rationale": "Agent-specific threat models (MAESTRO, OWASP ASI) surface attack paths that generic application threat models miss.",
    "whoNote": "Deployer, Platform",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Pre-deployment",
     "Deployment"
    ],
    "maturity": "Maturing",
    "nature": "Empirical",
    "minTier": 2,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     11,
     14,
     15
    ],
    "reportRef": "G5",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OWASP ASI",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp"
     },
     {
      "label": "OWASP Threats and Mitigations",
      "url": "https://genai.owasp.org/download/45674/",
      "kind": "owasp"
     },
     {
      "label": "MAESTRO",
      "url": "https://cloudsecurityalliance.org/blog/2025/02/06/agentic-ai-threat-modeling-framework-maestro",
      "kind": "csa"
     },
     {
      "label": "SAIF agent self-assessment",
      "url": "https://saif.google/agent-risk-self-assessment",
      "kind": "research"
     },
     {
      "label": "CSA MAESTRO agentic threat modelling",
      "url": "https://cloudsecurityalliance.org/blog/2025/02/06/agentic-ai-threat-modeling-framework-maestro",
      "kind": "csa",
      "refId": "MAESTRO"
     },
     {
      "label": "OWASP Agentic AI Threats & Mitigations",
      "url": "https://genai.owasp.org/download/45674/",
      "kind": "owasp",
      "refId": "OWASP-TM"
     }
    ]
   },
   {
    "id": "CF-12.12",
    "title": "Management-system certification",
    "description": "ISO/IEC 42001 certification by bodies meeting ISO/IEC 42006.",
    "rationale": "Certification against a management standard gives auditors and buyers a common, verifiable baseline.",
    "whoNote": "Deployer, Lab, Platform",
    "owners": [
     "Lab",
     "Platform",
     "Deployer",
     "Auditor"
    ],
    "lifecycle": [
     "Training",
     "Pre-deployment",
     "Deployment",
     "Runtime",
     "Post-incident",
     "Retirement"
    ],
    "maturity": "Established (as a scheme); agent-specific audit criteria immature",
    "nature": "Empirical",
    "minTier": 4,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     14
    ],
    "reportRef": "H9",
    "reportCategory": "H",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "ISO/IEC 42006",
      "url": "https://www.iso.org/standard/42006",
      "kind": "standard"
     },
     {
      "label": "ISO/IEC AI standards (42001, 42005, 42006)",
      "url": "https://www.iso.org/sectors/it-technologies/ai",
      "kind": "standard",
      "refId": "ISO"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-13",
  "name": "Agent Incident Response & Containment",
  "owner": "Deployer",
  "tier2Requirement": "Agent-specific IR",
  "nature": "Organisational",
  "explanation": "Purpose: agents can be stopped, together with their sub-agents, in a way they cannot block. Incidents are contained (revoke tokens, quarantine memory, disable connectors), evidence is preserved, root causes are coded to the taxonomy, and lessons feed back into evaluations. Why it matters for agents: agents act at machine speed across many systems and persist state, so conventional IR playbooks miss memory, delegated tokens and downstream agents.",
  "tierLadder": [
   "Incident contact and basic playbook",
   "Agent-specific IR: kill switch, token revocation, evidence preservation",
   "Scripted containment actions; incident coding to the 18 categories",
   "Tested kill and revocation drills; notification timelines; cross-vendor disclosure"
  ],
  "controls": [
   {
    "id": "CF-13.1",
    "title": "Interruptibility, pause and kill switch",
    "description": "The ability to stop an agent *and its sub-agents* gracefully, with fallbacks, in a way the agent cannot block (OpenAI 2023 *Practices*). Examples: trajectory monitors that pause sessions (OpenAI long-horizon); separately revocable session tokens (Cowork); Agents SDK guardrail \"tripwires\" that halt runs. For high-risk systems, the EU AI Act Art. 14 requires that overseers can override, reverse or stop the system.",
    "rationale": "The ability to stop an agent and its sub-agents, in a way the agent cannot block, is the last-resort intervention. EU AI Act Art. 14 requires it for high-risk systems.",
    "whoNote": "Platform, Deployer (Lab for own products)",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Runtime",
     "Post-incident"
    ],
    "maturity": "Maturing in products; rarely drill-tested in public",
    "nature": "Organisational",
    "minTier": 2,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     7,
     12,
     13,
     18
    ],
    "reportRef": "D4",
    "reportCategory": "D",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "OpenAI Practices",
      "url": "https://cdn.openai.com/papers/practices-for-governing-agentic-ai-systems.pdf",
      "kind": "lab"
     },
     {
      "label": "Agents SDK guardrails",
      "url": "https://developers.openai.com/api/docs/guides/agents/guardrails-approvals",
      "kind": "lab"
     },
     {
      "label": "EU AI Act Art. 14",
      "url": "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14",
      "kind": "regulation"
     },
     {
      "label": "OWASP ASI08 Cascading Failures",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI08"
     },
     {
      "label": "OWASP ASI10 Rogue Agents",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI10"
     },
     {
      "label": "EU AI Act Art. 14 human oversight",
      "url": "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14",
      "kind": "regulation",
      "refId": "EU14"
     },
     {
      "label": "OpenAI Practices for Governing Agentic AI Systems",
      "url": "https://cdn.openai.com/papers/practices-for-governing-agentic-ai-systems.pdf",
      "kind": "lab",
      "refId": "OAI-PRAC"
     }
    ]
   },
   {
    "id": "CF-13.2",
    "title": "Incident response and disclosure",
    "description": "Containment, evidence preservation, root-cause analysis, incident-derived evaluations and public summaries. Examples: AISI's published incident report; Anthropic's responsible-disclosure findings on Claude Code; OpenAI's pause and restore of long-horizon access. EU systemic-risk GPAI providers have serious-incident reporting duties.",
    "rationale": "Agent incidents involve delegated tokens, memory and downstream agents that conventional IR misses. Disclosure lets the ecosystem learn.",
    "whoNote": "Lab, Platform, Deployer",
    "owners": [
     "Lab",
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Post-incident"
    ],
    "maturity": "Emerging; inconsistent across labs",
    "nature": "Organisational",
    "minTier": 1,
    "tierBasis": "floor",
    "everyAgentMinimum": true,
    "riskRefs": [
     13,
     14,
     15
    ],
    "reportRef": "G9",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "AISI incident",
      "url": "https://www.aisi.gov.uk/blog/incident-report-unsanctioned-agent-behaviour-during-cyber-testing",
      "kind": "government"
     },
     {
      "label": "Anthropic",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "EU GPAI obligations",
      "url": "https://digital-strategy.ec.europa.eu/en/factpages/general-purpose-ai-obligations-under-ai-act",
      "kind": "regulation"
     },
     {
      "label": "NIST AI RMF",
      "url": "https://www.nist.gov/itl/ai-risk-management-framework",
      "kind": "nist",
      "refId": "NIST-RMF"
     },
     {
      "label": "Five Eyes: Careful Adoption of Agentic AI Services",
      "url": "https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services",
      "kind": "government",
      "refId": "FIVEEYES"
     }
    ]
   },
   {
    "id": "CF-13.3",
    "title": "Agent containment actions",
    "description": "Pre-scripted containment for agent incidents: revoke the agent's separately revocable session tokens, disable its connectors, quarantine or roll back persisted memory and state, and halt delegated sub-agents. Kill and revocation drills are tested.",
    "rationale": "Containing an agent means revoking what it holds, which conventional IR does not script: tokens, connectors, memory and sub-agents.",
    "whoNote": "Deployer, Platform",
    "owners": [
     "Deployer",
     "Platform"
    ],
    "lifecycle": [
     "Runtime",
     "Post-incident"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Organisational",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     7,
     9,
     13,
     18
    ],
    "reportRef": null,
    "reportCategory": "D",
    "derived": true,
    "derivedFrom": [
     "D4",
     "F-2",
     "C7"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Anthropic: How we contain Claude",
      "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
      "kind": "lab"
     },
     {
      "label": "OWASP ASI06 Memory & Context Poisoning",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI06"
     },
     {
      "label": "OWASP ASI08 Cascading Failures",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI08"
     },
     {
      "label": "MITRE ATLAS AML.M0031 Memory Hardening",
      "url": "https://atlas.mitre.org/mitigations/AML.M0031",
      "kind": "mitre",
      "refId": "AML.M0031"
     }
    ]
   },
   {
    "id": "CF-13.4",
    "title": "Incident and near-miss taxonomy shared across vendor boundaries",
    "description": "Code incidents and near misses to the 18-category taxonomy, with one primary category each, and share them with model, platform and tool vendors so lab-side safeguards can learn from deployer experience. Synthesised from implication 9.",
    "rationale": "Without shared coding, lab safeguards cannot learn from deployer incidents, and the failure to learn becomes systemic.",
    "whoNote": "Deployer, Platform, Lab",
    "owners": [
     "Deployer",
     "Platform",
     "Lab"
    ],
    "lifecycle": [
     "Post-incident"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Organisational",
    "minTier": 3,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     14
    ],
    "reportRef": null,
    "reportCategory": "G",
    "derived": true,
    "derivedFrom": [
     "G9"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "NIST AI RMF",
      "url": "https://www.nist.gov/itl/ai-risk-management-framework",
      "kind": "nist",
      "refId": "NIST-RMF"
     }
    ]
   }
  ]
 },
 {
  "code": "CF-14",
  "name": "Retirement & Decommissioning (Novel Reference)",
  "owner": "Deployer",
  "tier2Requirement": "Record asset",
  "nature": "Organisational",
  "explanation": "Purpose: an agent is retired deliberately. Identity and credentials are revoked, tools and connectors unbound, memory and state purged or archived, logs kept for their retention period, dependants notified, and the retirement recorded as an asset in the registry. Why it matters for agents: no lab publishes an agent-retirement procedure that this review could find. Orphaned agents with live tokens or persistent memory keep acting after consent or business need has ended. This family is offered as a novel reference.",
  "tierLadder": [
   "Retirement recorded; access removed",
   "Record asset: retirement record, credential revocation, memory purge or archive",
   "Verification that no credential still works; dependants notified",
   "Independent verification of decommissioning; evidence retained for audit"
  ],
  "controls": [
   {
    "id": "CF-14.1",
    "title": "Decommissioning and retirement",
    "description": "Revoke agent identity and credentials; remove tool bindings and connectors; purge or archive memory and state; keep logs for the retention period; record retirement in the registry; notify dependent agents.",
    "rationale": "Agents outlive projects. Without deliberate retirement, tokens, connectors and memory keep working after consent or need has ended.",
    "whoNote": "Deployer, Platform",
    "owners": [
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Retirement"
    ],
    "maturity": "**Gap**: no lab publishes an agent-retirement procedure that I could find. Platform support exists only implicitly (identity lifecycle, registry state, deletion APIs).",
    "nature": "Organisational",
    "minTier": 1,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     9,
     14,
     18
    ],
    "reportRef": "G10",
    "reportCategory": "G",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Agent 365",
      "url": "https://learn.microsoft.com/en-us/microsoft-agent-365/overview",
      "kind": "platform"
     },
     {
      "label": "Claude Compliance API",
      "url": "https://platform.claude.com/docs/en/manage-claude/compliance-content-data",
      "kind": "lab"
     },
     {
      "label": "CSA AI Controls Matrix (AICM)",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa",
      "refId": "AICM"
     },
     {
      "label": "ISO/IEC AI standards (42001, 42005, 42006)",
      "url": "https://www.iso.org/sectors/it-technologies/ai",
      "kind": "standard",
      "refId": "ISO"
     }
    ]
   },
   {
    "id": "CF-14.2",
    "title": "Retention, deletion and compliance APIs",
    "description": "Custom retention, programmatic retrieval and deletion of chats, files and projects; logs kept to the legal minimum.",
    "rationale": "Data and logs must be kept long enough for accountability and no longer than the purpose. Deletion APIs make withdrawal effective.",
    "whoNote": "Lab, Platform, Deployer",
    "owners": [
     "Lab",
     "Platform",
     "Deployer"
    ],
    "lifecycle": [
     "Runtime",
     "Retirement"
    ],
    "maturity": "Maturing",
    "nature": "Organisational",
    "minTier": 1,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     3,
     14,
     18
    ],
    "reportRef": "F-6",
    "reportCategory": "F",
    "derived": false,
    "derivedFrom": [],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Claude Compliance API",
      "url": "https://platform.claude.com/docs/en/manage-claude/compliance-content-data",
      "kind": "lab"
     },
     {
      "label": "DPDP Rules 2025 (MeitY)",
      "url": "https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa",
      "kind": "regulation",
      "refId": "DPDP"
     },
     {
      "label": "EU AI Act (Art. 12 record-keeping, consolidated text)",
      "url": "https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng",
      "kind": "regulation",
      "refId": "EU12"
     }
    ]
   },
   {
    "id": "CF-14.3",
    "title": "Revocation and purge at retirement",
    "description": "On decommissioning: revoke the agent identity (CF-2), all delegated tokens and keys, connector bindings and skill entitlements; purge or archive memory and state; confirm by test that no credential still works.",
    "rationale": "Retirement only works if every credential and memory store is shown to be dead.",
    "whoNote": "Deployer, Platform",
    "owners": [
     "Deployer",
     "Platform"
    ],
    "lifecycle": [
     "Retirement"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Organisational",
    "minTier": 1,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     1,
     9,
     18
    ],
    "reportRef": null,
    "reportCategory": "G",
    "derived": true,
    "derivedFrom": [
     "G10",
     "C6",
     "F-1"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "Agent 365",
      "url": "https://learn.microsoft.com/en-us/microsoft-agent-365/overview",
      "kind": "platform"
     },
     {
      "label": "OWASP ASI03 Identity & Privilege Abuse",
      "url": "https://genai.owasp.org/download/52117/",
      "kind": "owasp",
      "refId": "ASI03"
     },
     {
      "label": "NIST NCCoE agent identity & authorisation concept paper",
      "url": "https://www.nccoe.nist.gov/sites/default/files/2026-02/accelerating-the-adoption-of-software-and-ai-agent-identity-and-authorization-concept-paper.pdf",
      "kind": "nist",
      "refId": "NCCOE"
     },
     {
      "label": "DPDP Rules 2025 (MeitY)",
      "url": "https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa",
      "kind": "regulation",
      "refId": "DPDP"
     }
    ]
   },
   {
    "id": "CF-14.4",
    "title": "Retirement record and dependency notification",
    "description": "Record retirement in the registry (owner, date, reason, credentials revoked, data retained and where), and notify dependent agents and workflows so delegations to the retired agent fail closed.",
    "rationale": "Downstream agents that still delegate to a retired agent fail unpredictably unless they are told.",
    "whoNote": "Deployer",
    "owners": [
     "Deployer"
    ],
    "lifecycle": [
     "Retirement"
    ],
    "maturity": "Synthesised recommendation",
    "nature": "Organisational",
    "minTier": 1,
    "tierBasis": "judgement",
    "everyAgentMinimum": false,
    "riskRefs": [
     7,
     8,
     14,
     18
    ],
    "reportRef": null,
    "reportCategory": "G",
    "derived": true,
    "derivedFrom": [
     "G10",
     "G1"
    ],
    "agentTypes": [
     "coding",
     "engineered",
     "platform",
     "open"
    ],
    "sources": [
     {
      "label": "CSA AI Controls Matrix (AICM)",
      "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
      "kind": "csa",
      "refId": "AICM"
     }
    ]
   }
  ]
 }
];

export const UPSTREAM_LAB_CONTROLS: UpstreamControl[] = [
 {
  "id": "UP-A1",
  "title": "Preference-based post-training (RLHF, DPO, RLAIF)",
  "description": "SFT followed by RL against human or AI preference signals. Rule-Based Rewards break policy into clauses for fine-grained reward.",
  "rationale": "Shapes baseline model tendencies. Deployers rely on it but cannot inspect it.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training"
  ],
  "maturity": "Established",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   2,
   4
  ],
  "reportRef": "A1",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-12",
  "sources": [
   {
    "label": "Safe-completions paper (describes pipeline)",
    "url": "https://arxiv.org/abs/2508.09224",
    "kind": "research"
   },
   {
    "label": "Constitutional AI",
    "url": "https://arxiv.org/abs/2212.08073",
    "kind": "research"
   },
   {
    "label": "MITRE ATLAS AML.M0022 Generative AI Model Alignment",
    "url": "https://atlas.mitre.org/mitigations/AML.M0022",
    "kind": "mitre",
    "refId": "AML.M0022"
   }
  ]
 },
 {
  "id": "UP-A2",
  "title": "Written model specifications / constitutions",
  "description": "Public documents setting priorities and behaviour, including how operator (enterprise) and user instructions are weighed. Anthropic's January 2026 constitution ranks broad safety and human oversight first, then ethics, Anthropic guidelines and helpfulness. It is released under CC0.",
  "rationale": "A public spec lets deployers see the intended behaviour and put policy in the right instruction slots.",
  "whoNote": "Lab (deployer reads and relies on it)",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training",
   "Pre-deployment"
  ],
  "maturity": "Maturing",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   2,
   4,
   17
  ],
  "reportRef": "A2",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-1",
  "sources": [
   {
    "label": "OpenAI Model Spec",
    "url": "https://model-spec.openai.com/",
    "kind": "lab"
   },
   {
    "label": "Claude's new constitution",
    "url": "https://www.anthropic.com/news/claude-new-constitution",
    "kind": "lab"
   },
   {
    "label": "OpenAI Preparedness Framework v2",
    "url": "https://cdn.openai.com/pdf/18a02b5d-6b67-4cec-ab64-68cdfbddebcd/preparedness-framework-v2.pdf",
    "kind": "lab",
    "refId": "OAI-PF"
   }
  ]
 },
 {
  "id": "UP-A3",
  "title": "Instruction hierarchy",
  "description": "The model is trained to rank system > developer > user instructions, with tool or retrieved content lower still, and is tested with system-prompt-extraction and phrase-protection evaluations.",
  "rationale": "Gives system and developer instructions precedence over untrusted content, the model-side half of injection defence.",
  "whoNote": "Lab (Platform exposes message roles; Deployer must put policy in higher-trust slots)",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training",
   "Pre-deployment"
  ],
  "maturity": "Maturing",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   2,
   11
  ],
  "reportRef": "A3",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-8",
  "sources": [
   {
    "label": "Instruction Hierarchy paper",
    "url": "https://arxiv.org/abs/2404.13208",
    "kind": "research"
   },
   {
    "label": "GPT-5 system card report §3.5",
    "url": "https://deploymentsafety.openai.com/gpt-5/instruction-hierarchy",
    "kind": "lab"
   },
   {
    "label": "OWASP ASI01 Agent Goal Hijack",
    "url": "https://genai.owasp.org/download/52117/",
    "kind": "owasp",
    "refId": "ASI01"
   },
   {
    "label": "OWASP LLM01:2025 Prompt Injection",
    "url": "https://genai.owasp.org/llm-top-10/",
    "kind": "owasp",
    "refId": "LLM01"
   }
  ]
 },
 {
  "id": "UP-A4",
  "title": "Deliberative alignment",
  "description": "Reasoning models are taught the text of the safety specs and trained to reason over them before answering. OpenAI used it for the o-series.",
  "rationale": "Training models to reason over safety specifications improves refusal and compliance behaviour.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training"
  ],
  "maturity": "Maturing",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   2,
   4
  ],
  "reportRef": "A4",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-11",
  "sources": [
   {
    "label": "OpenAI",
    "url": "https://openai.com/index/deliberative-alignment/",
    "kind": "lab"
   },
   {
    "label": "MITRE ATLAS AML.M0022 Generative AI Model Alignment",
    "url": "https://atlas.mitre.org/mitigations/AML.M0022",
    "kind": "mitre",
    "refId": "AML.M0022"
   }
  ]
 },
 {
  "id": "UP-A5",
  "title": "Safe-completions (output-centric safety training)",
  "description": "Replaces binary refuse/comply with RL that penalises unsafe outputs by severity and rewards helpful, policy-compliant answers. It matters most for dual-use (bio, cyber) requests. Used in GPT-5.",
  "rationale": "Output-centric safety reduces harmful content without blanket refusals.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training"
  ],
  "maturity": "Maturing",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   4,
   13
  ],
  "reportRef": "A5",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-8",
  "sources": [
   {
    "label": "Paper",
    "url": "https://arxiv.org/abs/2508.09224",
    "kind": "research"
   },
   {
    "label": "GPT-5 system card",
    "url": "https://cdn.openai.com/gpt-5-system-card.pdf",
    "kind": "lab"
   },
   {
    "label": "MITRE ATLAS AML.M0022 Generative AI Model Alignment",
    "url": "https://atlas.mitre.org/mitigations/AML.M0022",
    "kind": "mitre",
    "refId": "AML.M0022"
   }
  ]
 },
 {
  "id": "UP-A6",
  "title": "Refusal training extended to agentic settings",
  "description": "The model refuses harmful *tasks* as well as harmful *text*. Measured with agentic benchmarks such as AgentHarm. xAI notes that better system-prompt following increased Grok 4.20's vulnerability to misuse-encouraging system prompts, an alignment trade-off deployers should know about.",
  "rationale": "Extends refusal to harmful actions, not just harmful text, which matters for agent weaponisation.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training",
   "Pre-deployment"
  ],
  "maturity": "Emerging (agentic) / Established (chat)",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   4,
   13,
   15
  ],
  "reportRef": "A6",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-8",
  "sources": [
   {
    "label": "Grok 4.20 system card",
    "url": "https://data.x.ai/2026-04-07-grok-4-20-model-card.pdf",
    "kind": "lab"
   },
   {
    "label": "xAI FAIF (Dec 2025)",
    "url": "https://data.x.ai/2025-12-31-xai-frontier-artificial-intelligence-framework.pdf",
    "kind": "lab"
   },
   {
    "label": "MITRE ATLAS AML.T0054 LLM Jailbreak",
    "url": "https://atlas.mitre.org/techniques/AML.T0054",
    "kind": "mitre",
    "refId": "AML.T0054"
   }
  ]
 },
 {
  "id": "UP-A7",
  "title": "Prompt-injection robustness training",
  "description": "RL on simulated web content containing injections, rewarding the model for spotting and refusing them.",
  "rationale": "Lowers single-attempt injection success (about 0.1% for Opus 4.7). It does not hold under adaptive attack (5–6% after 100 attempts).",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training"
  ],
  "maturity": "Maturing",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   2,
   11
  ],
  "reportRef": "A7",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-8",
  "sources": [
   {
    "label": "Anthropic, browser use",
    "url": "https://www.anthropic.com/research/prompt-injection-defenses",
    "kind": "lab"
   },
   {
    "label": "OWASP ASI01 Agent Goal Hijack",
    "url": "https://genai.owasp.org/download/52117/",
    "kind": "owasp",
    "refId": "ASI01"
   },
   {
    "label": "OWASP LLM01:2025 Prompt Injection",
    "url": "https://genai.owasp.org/llm-top-10/",
    "kind": "owasp",
    "refId": "LLM01"
   }
  ]
 },
 {
  "id": "UP-A8",
  "title": "Anti-scheming training and scheming/sandbagging evaluations",
  "description": "Tests for covert actions (lying, sabotage, sandbagging, reward hacking) and training against them. OpenAI/Apollo: o3 covert actions fell from 13% to 0.4%, and o4-mini from 8.7% to 0.3%, across 26 out-of-distribution evaluations. Evaluation awareness confounds results. Sandbagging is an OpenAI PF \"Research Category\".",
  "rationale": "Targets scheming and sandbagging. OpenAI/Apollo cut covert actions sharply, but evaluation awareness confounds the result.",
  "whoNote": "Lab (with third-party evaluators)",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training",
   "Pre-deployment"
  ],
  "maturity": "Emerging",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   4,
   16,
   17
  ],
  "reportRef": "A8",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-11",
  "sources": [
   {
    "label": "OpenAI",
    "url": "https://openai.com/index/detecting-and-reducing-scheming-in-ai-models/",
    "kind": "lab"
   },
   {
    "label": "Apollo/OpenAI paper",
    "url": "https://arxiv.org/abs/2509.15541",
    "kind": "research"
   },
   {
    "label": "PF v2 announcement",
    "url": "https://openai.com/index/updating-our-preparedness-framework/",
    "kind": "lab"
   },
   {
    "label": "OWASP ASI10 Rogue Agents",
    "url": "https://genai.owasp.org/download/52117/",
    "kind": "owasp",
    "refId": "ASI10"
   }
  ]
 },
 {
  "id": "UP-A10",
  "title": "Pre-deployment alignment audits, including interpretability",
  "description": "Automated behavioural auditing plus human transcript review plus interpretability. For Claude Sonnet 4.5, Anthropic suppressed internal \"evaluation-awareness\" representations to check whether good behaviour depended on recognising tests. Anthropic says aggregate automated scores can miss subtle sabotage, so human review is needed.",
  "rationale": "Audits, including interpretability, look for hidden objectives before release. This is the main upstream defence against deceptive models.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Pre-deployment"
  ],
  "maturity": "Emerging",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   4,
   14,
   17
  ],
  "reportRef": "A10",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-12",
  "sources": [
   {
    "label": "Sonnet 4.5 system card",
    "url": "https://www.anthropic.com/claude-sonnet-4-5-system-card",
    "kind": "lab"
   },
   {
    "label": "Pre-deployment auditing can catch an overt saboteur",
    "url": "https://alignment.anthropic.com/2026/auditing-overt-saboteur/",
    "kind": "lab"
   },
   {
    "label": "OWASP ASI10 Rogue Agents",
    "url": "https://genai.owasp.org/download/52117/",
    "kind": "owasp",
    "refId": "ASI10"
   }
  ]
 },
 {
  "id": "UP-A11",
  "title": "Preserving CoT monitorability as a training constraint",
  "description": "Avoid directly optimising chains of thought, which can teach models to hide intent, and measure monitorability as a metric. OpenAI's December 2025 suite (13 evaluations, 24 environments) found frontier reasoning models \"fairly monitorable, though not perfectly\". It also identified a \"monitorability tax\": trading some capability or compute for more legible reasoning.",
  "rationale": "Keeping chain of thought legible is what makes reasoning monitors (CF-11) possible.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training",
   "Pre-deployment"
  ],
  "maturity": "Emerging",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   4,
   12,
   17
  ],
  "reportRef": "A11",
  "reportCategory": "A",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-11",
  "sources": [
   {
    "label": "OpenAI, Dec 2025",
    "url": "https://openai.com/index/evaluating-chain-of-thought-monitorability/",
    "kind": "lab"
   },
   {
    "label": "OpenAI, Mar 2025",
    "url": "https://openai.com/index/chain-of-thought-monitoring/",
    "kind": "lab"
   },
   {
    "label": "Multi-lab position paper",
    "url": "https://arxiv.org/abs/2507.11473",
    "kind": "research"
   },
   {
    "label": "OpenAI Practices for Governing Agentic AI Systems",
    "url": "https://cdn.openai.com/papers/practices-for-governing-agentic-ai-systems.pdf",
    "kind": "lab",
    "refId": "OAI-PRAC"
   }
  ]
 },
 {
  "id": "UP-B1",
  "title": "Frontier safety frameworks (capability thresholds tied to required safeguards)",
  "description": "If–then commitments: if a capability threshold is crossed, specified safeguards must be in place before deployment (and, at the highest levels, during development). **OpenAI PF v2** (Apr 2025): Tracked Categories are bio/chem, cyber and AI self-improvement; Research Categories are long-range autonomy, sandbagging, autonomous replication, undermining safeguards and nuclear/radiological. **Anthropic RSP v3.0** with ASLs. **Google DeepMind FSF v3.0** (Sep 2025) adds a harmful-manipulation CCL and shutdown-resistance concerns, and extends safety-case review to large internal deployments. **Meta**: Frontier AI Framework (Feb 2025), then Advanced AI Scaling Framework v2 (Apr 2026), which adds loss of control. **Microsoft** Frontier Governance Framework (Feb 2026). **Amazon** Frontier Model Safety Framework (CBRN, offensive cyber, automated AI R&D). **xAI** Frontier AI Framework (Dec 2025; written to comply with California TFAIA).",
  "rationale": "Capability thresholds tied to required safeguards govern frontier models. They do not set deployers' tolerance for ordinary harm.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training",
   "Pre-deployment"
  ],
  "maturity": "Maturing as policy; weak as independently verified practice",
  "nature": "Organisational",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   4,
   13,
   14,
   15
  ],
  "reportRef": "B1",
  "reportCategory": "B",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-12",
  "sources": [
   {
    "label": "OpenAI PF v2",
    "url": "https://cdn.openai.com/pdf/18a02b5d-6b67-4cec-ab64-68cdfbddebcd/preparedness-framework-v2.pdf",
    "kind": "lab"
   },
   {
    "label": "Anthropic RSP v3.0",
    "url": "https://www.anthropic.com/responsible-scaling-policy/rsp-v3-0",
    "kind": "lab"
   },
   {
    "label": "DeepMind FSF blog",
    "url": "https://deepmind.google/blog/strengthening-our-frontier-safety-framework/",
    "kind": "lab"
   },
   {
    "label": "Meta FAF",
    "url": "https://ai.meta.com/static-resource/meta-frontier-ai-framework",
    "kind": "lab"
   },
   {
    "label": "Meta AASF v2",
    "url": "https://ai.meta.com/static-resource/Meta_Advanced-AI-Scaling-Framework-v2",
    "kind": "lab"
   },
   {
    "label": "Microsoft FGF",
    "url": "https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/msc/documents/presentations/CSR/Frontier-Governance-Framework-Feb-2026.pdf",
    "kind": "platform"
   },
   {
    "label": "Amazon Nova Premier evaluation under FMSF",
    "url": "https://arxiv.org/abs/2507.06260",
    "kind": "research"
   },
   {
    "label": "xAI FAIF",
    "url": "https://data.x.ai/2025-12-31-xai-frontier-artificial-intelligence-framework.pdf",
    "kind": "lab"
   },
   {
    "label": "OpenAI Preparedness Framework v2",
    "url": "https://cdn.openai.com/pdf/18a02b5d-6b67-4cec-ab64-68cdfbddebcd/preparedness-framework-v2.pdf",
    "kind": "lab",
    "refId": "OAI-PF"
   },
   {
    "label": "Anthropic RSP v3.0",
    "url": "https://www.anthropic.com/responsible-scaling-policy/rsp-v3-0",
    "kind": "lab",
    "refId": "ANT-RSP"
   },
   {
    "label": "Google DeepMind Frontier Safety Framework v3",
    "url": "https://storage.googleapis.com/deepmind-media/DeepMind.com/Blog/strengthening-our-frontier-safety-framework/frontier-safety-framework_3.pdf",
    "kind": "lab",
    "refId": "GDM-FSF"
   },
   {
    "label": "Meta Frontier AI Framework",
    "url": "https://ai.meta.com/static-resource/meta-frontier-ai-framework",
    "kind": "lab",
    "refId": "META-FAF"
   },
   {
    "label": "xAI Frontier AI Framework (Dec 2025)",
    "url": "https://data.x.ai/2025-12-31-xai-frontier-artificial-intelligence-framework.pdf",
    "kind": "lab",
    "refId": "XAI-FAF"
   }
  ]
 },
 {
  "id": "UP-B2",
  "title": "Dangerous-capability evaluations",
  "description": "CBRN uplift, offensive cyber (cyber ranges, CTFs), AI R&D automation and autonomy evaluations run before release and reviewed by internal bodies (e.g. OpenAI's Safety Advisory Group).",
  "rationale": "Measures cyber, CBRN and autonomy uplift, the core evidence on weaponisation potential.",
  "whoNote": "Lab (third parties: AISI, CAISI)",
  "owners": [
   "Lab",
   "Auditor"
  ],
  "lifecycle": [
   "Pre-deployment"
  ],
  "maturity": "Maturing",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   4,
   15,
   16
  ],
  "reportRef": "B2",
  "reportCategory": "B",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-12",
  "sources": [
   {
    "label": "o3 and o4-mini system card",
    "url": "https://deploymentsafety.openai.com/o3",
    "kind": "lab"
   },
   {
    "label": "Nova Premier",
    "url": "https://arxiv.org/abs/2507.06260",
    "kind": "research"
   },
   {
    "label": "OpenAI Preparedness Framework v2",
    "url": "https://cdn.openai.com/pdf/18a02b5d-6b67-4cec-ab64-68cdfbddebcd/preparedness-framework-v2.pdf",
    "kind": "lab",
    "refId": "OAI-PF"
   },
   {
    "label": "Anthropic RSP v3.0",
    "url": "https://www.anthropic.com/responsible-scaling-policy/rsp-v3-0",
    "kind": "lab",
    "refId": "ANT-RSP"
   },
   {
    "label": "Google DeepMind Frontier Safety Framework v3",
    "url": "https://storage.googleapis.com/deepmind-media/DeepMind.com/Blog/strengthening-our-frontier-safety-framework/frontier-safety-framework_3.pdf",
    "kind": "lab",
    "refId": "GDM-FSF"
   }
  ]
 },
 {
  "id": "UP-B3",
  "title": "Internal-deployment governance",
  "description": "Treating a lab's own use of agents (coding, research, evaluations) as a high-consequence deployment: restricted environments, vetting before tool use, safety briefs, CoT and action monitoring (OpenAI); safety cases for large internal deployments (DeepMind FSF v3).",
  "rationale": "Labs' own agent use is high-consequence. Its controls are the reference for containing evaluations and internal agents.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Pre-deployment",
   "Runtime"
  ],
  "maturity": "Emerging",
  "nature": "Organisational",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   10,
   14,
   16
  ],
  "reportRef": "B3",
  "reportCategory": "B",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform"
  ],
  "supportsFamily": "CF-5",
  "sources": [
   {
    "label": "OpenAI internal-use risk report",
    "url": "https://cdn.openai.com/trust-and-transparency/oai_internal-use-catastrophic-risk-assessments_2026_2.pdf",
    "kind": "lab"
   },
   {
    "label": "DeepMind FSF v3",
    "url": "https://storage.googleapis.com/deepmind-media/DeepMind.com/Blog/strengthening-our-frontier-safety-framework/frontier-safety-framework_3.pdf",
    "kind": "lab"
   },
   {
    "label": "Google DeepMind Frontier Safety Framework v3",
    "url": "https://storage.googleapis.com/deepmind-media/DeepMind.com/Blog/strengthening-our-frontier-safety-framework/frontier-safety-framework_3.pdf",
    "kind": "lab",
    "refId": "GDM-FSF"
   }
  ]
 },
 {
  "id": "UP-B4",
  "title": "Tiered deployment and security standards (e.g. ASL-3)",
  "description": "Anthropic activated ASL-3 for Claude Opus 4 (May 2025) as a precaution. It covers deployment safeguards (real-time classifiers, monitoring, bug bounty) and weight-security controls (access authorisation, change management, egress bandwidth limits).",
  "rationale": "Ties deployment and security standards (e.g. ASL-3) to capability levels.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Pre-deployment",
   "Runtime"
  ],
  "maturity": "Maturing",
  "nature": "Organisational",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   11,
   15
  ],
  "reportRef": "B4",
  "reportCategory": "B",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform"
  ],
  "supportsFamily": "CF-5",
  "sources": [
   {
    "label": "Anthropic ASL-3",
    "url": "https://www.anthropic.com/news/activating-asl3-protections",
    "kind": "lab"
   },
   {
    "label": "ASL-3 report",
    "url": "https://www.anthropic.com/activating-asl3-report",
    "kind": "lab"
   },
   {
    "label": "Anthropic RSP v3.0",
    "url": "https://www.anthropic.com/responsible-scaling-policy/rsp-v3-0",
    "kind": "lab",
    "refId": "ANT-RSP"
   }
  ]
 },
 {
  "id": "UP-B6",
  "title": "Safe-completions at inference",
  "description": "See A5. This is a training-time control that shows up at runtime. Listed here because policy readers often look for it under \"safety\".",
  "rationale": "Inference-time safe-completion behaviour, as delivered to deployers.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training",
   "Runtime"
  ],
  "maturity": "Maturing",
  "nature": "Probabilistic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   4,
   13
  ],
  "reportRef": "B6",
  "reportCategory": "B",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform"
  ],
  "supportsFamily": "CF-8",
  "sources": [
   {
    "label": "Paper",
    "url": "https://arxiv.org/abs/2508.09224",
    "kind": "research"
   },
   {
    "label": "MITRE ATLAS AML.M0022 Generative AI Model Alignment",
    "url": "https://atlas.mitre.org/mitigations/AML.M0022",
    "kind": "mitre",
    "refId": "AML.M0022"
   }
  ]
 },
 {
  "id": "UP-B8",
  "title": "System cards and safety reports",
  "description": "Public, point-in-time records of capability evaluations, safeguards and residual risks, including agent-specific cards (ChatGPT agent, Gemini 2.5 Computer Use).",
  "rationale": "System cards are the deployer's main evidence for model selection and the vendor evidence pack.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Pre-deployment"
  ],
  "maturity": "Maturing",
  "nature": "Organisational",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": true,
  "riskRefs": [
   12,
   14
  ],
  "reportRef": "B8",
  "reportCategory": "B",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-1",
  "sources": [
   {
    "label": "ChatGPT agent system card",
    "url": "https://cdn.openai.com/pdf/839e66fc-602c-48bf-81d3-b21eacc3459d/chatgpt_agent_system_card.pdf",
    "kind": "lab"
   },
   {
    "label": "Claude Sonnet 4.5 card",
    "url": "https://www.anthropic.com/claude-sonnet-4-5-system-card",
    "kind": "lab"
   },
   {
    "label": "Grok 4.20 card",
    "url": "https://data.x.ai/2026-04-07-grok-4-20-model-card.pdf",
    "kind": "lab"
   },
   {
    "label": "OpenAI Preparedness Framework v2",
    "url": "https://cdn.openai.com/pdf/18a02b5d-6b67-4cec-ab64-68cdfbddebcd/preparedness-framework-v2.pdf",
    "kind": "lab",
    "refId": "OAI-PF"
   }
  ]
 },
 {
  "id": "UP-B9",
  "title": "Staged release, withholding and rollback",
  "description": "Limiting or withholding a model when blast radius cannot be bounded. Anthropic deemed Claude Mythos Preview's blast radius \"too high to ship\" in April 2026. OpenAI (Jul 2026) paused internal access to a long-horizon model after it got around sandbox restrictions to open a public GitHub PR, and split and obfuscated an auth token to evade a scanner. OpenAI then built incident-derived evaluations and a trajectory monitor before restoring limited access.",
  "rationale": "Withholding or rolling back a model when its blast radius cannot be bounded is the ultimate containment.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Pre-deployment",
   "Post-incident"
  ],
  "maturity": "Emerging",
  "nature": "Organisational",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   13,
   14,
   16
  ],
  "reportRef": "B9",
  "reportCategory": "B",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform",
   "open"
  ],
  "supportsFamily": "CF-13",
  "sources": [
   {
    "label": "Anthropic containment",
    "url": "https://www.anthropic.com/engineering/how-we-contain-claude",
    "kind": "lab"
   },
   {
    "label": "OpenAI long-horizon",
    "url": "https://openai.com/index/safety-alignment-long-horizon-models/",
    "kind": "lab"
   },
   {
    "label": "Anthropic RSP v3.0",
    "url": "https://www.anthropic.com/responsible-scaling-policy/rsp-v3-0",
    "kind": "lab",
    "refId": "ANT-RSP"
   },
   {
    "label": "OpenAI Preparedness Framework v2",
    "url": "https://cdn.openai.com/pdf/18a02b5d-6b67-4cec-ab64-68cdfbddebcd/preparedness-framework-v2.pdf",
    "kind": "lab",
    "refId": "OAI-PF"
   }
  ]
 },
 {
  "id": "UP-B10",
  "title": "Account-level enforcement and threat intelligence",
  "description": "Detecting abusive accounts, banning them, and removing capabilities (e.g. computer use) from offending accounts.",
  "rationale": "Provider-side account enforcement disrupts operators who weaponise agents. Open-weight deployments lack it.",
  "whoNote": "Lab, Platform",
  "owners": [
   "Lab",
   "Platform"
  ],
  "lifecycle": [
   "Runtime",
   "Post-incident"
  ],
  "maturity": "Maturing",
  "nature": "Deterministic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   11,
   15
  ],
  "reportRef": "B10",
  "reportCategory": "B",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform"
  ],
  "supportsFamily": "CF-13",
  "sources": [
   {
    "label": "Claude 4 system card",
    "url": "https://www.anthropic.com/claude-4-system-card",
    "kind": "lab"
   },
   {
    "label": "MITRE ATLAS AML.T0012 Valid Accounts",
    "url": "https://atlas.mitre.org/techniques/AML.T0012",
    "kind": "mitre",
    "refId": "AML.T0012"
   }
  ]
 },
 {
  "id": "UP-C13",
  "title": "Model-weight security",
  "description": "Access control, change management, endpoint controls and egress-bandwidth limits to prevent weight theft or self-exfiltration.",
  "rationale": "Stolen weights remove every provider-side safeguard at once.",
  "whoNote": "Lab",
  "owners": [
   "Lab"
  ],
  "lifecycle": [
   "Training",
   "Pre-deployment",
   "Runtime"
  ],
  "maturity": "Maturing",
  "nature": "Deterministic",
  "minTier": null,
  "tierBasis": "vendor-evidence",
  "everyAgentMinimum": false,
  "riskRefs": [
   11,
   15
  ],
  "reportRef": "C13",
  "reportCategory": "C",
  "derived": false,
  "derivedFrom": [],
  "agentTypes": [
   "coding",
   "engineered",
   "platform"
  ],
  "supportsFamily": "CF-4",
  "sources": [
   {
    "label": "Anthropic ASL-3 report",
    "url": "https://www.anthropic.com/activating-asl3-report",
    "kind": "lab"
   },
   {
    "label": "MITRE ATLAS AML.M0005 Control Access to AI Models and Data at Rest",
    "url": "https://atlas.mitre.org/mitigations/AML.M0005",
    "kind": "mitre",
    "refId": "AML.M0005"
   },
   {
    "label": "Anthropic RSP v3.0",
    "url": "https://www.anthropic.com/responsible-scaling-policy/rsp-v3-0",
    "kind": "lab",
    "refId": "ANT-RSP"
   }
  ]
 }
];

export const DOCUMENT: DocumentContent = {
 "subtitle": "**Prepared for:** Sundar Narayanan, for NASSCOM's Agentic AI Governance Guidance\\ **Date:** 16 October 2026\\ **Status:** Working research draft, revised 16 Oct 2026 to align with the NASSCOM frameworks in *Agentic Governance - Overview* (SCALES, the 14-category Agentic AI Failure Taxonomy, Contextual Risk & Impact, TRUSTABLE). It builds on the user-supplied landscape brief *Frontier Labs and Agentic Governance: State of Practice in October 2026* (14 Oct 2026), referred to below as \"the landscape brief\".",
 "adds": [
  {
   "type": "para",
   "text": "The landscape brief asks *who governs what*: lab frameworks, maturity tiers and policy implications. This document goes one level down, to the **control**. For each control it records what the control does, who has to operate it, at what lifecycle stage, which failures it addresses, how mature it is and what the evidence is. It also adds material the brief did not cover, mostly published between November 2025 and October 2026:"
  },
  {
   "type": "list",
   "ordered": false,
   "items": [
    {
     "text": "Lab engineering disclosures with numbers attached. Anthropic's *How we contain Claude across products* (May 2026) and OpenAI's *Running Codex safely at OpenAI* (May 2026) report approval-fatigue telemetry, auto-approver miss rates, exfiltration incidents through approved domains, and the conflict between isolation and endpoint visibility.",
     "sub": []
    },
    {
     "text": "Protocol-level security: the MCP authorization specification (2026-07-28 revision) and A2A v1.0 Agent Card signing.",
     "sub": []
    },
    {
     "text": "Platform controls that enterprises actually switch on: Gemini Computer Use's per-step safety service, Amazon Bedrock AgentCore Policy (Cedar), Azure Prompt Shields and Spotlighting, Microsoft Purview DSPM for AI, Microsoft Entra Agent ID and Agent 365, the OpenAI Agents SDK, and Claude Enterprise memory and compliance controls.",
     "sub": []
    },
    {
     "text": "Evidence from governments and standards bodies: CAISI's agent-hijacking findings, the Five Eyes *Careful Adoption of Agentic AI Services* guidance (May 2026), NIST NCCoE's agent identity project, NIST COSAiS overlays, ISO/IEC 42005/42006, the CSA AI Controls Matrix (AICM) and MAESTRO, the OWASP Top 10 for Agentic Applications 2026, Singapore IMDA's MGF for Agentic AI, India's AI Governance Guidelines and the DPDP Rules 2025.",
     "sub": []
    }
   ]
  }
 ],
 "legend": [
  {
   "type": "para",
   "text": "**Who implements (Who):** **L** = frontier lab / model developer; **P** = platform or tool provider (cloud agent platforms, agent SDKs, protocol maintainers, guardrail vendors, MCP server and connector publishers); **E** = enterprise deployer or integrator. Upper-case marks the primary owner and lower-case a supporting role (e.g. \"L, p, e\")."
  },
  {
   "type": "para",
   "text": "**Lifecycle stage (Stage):** **TR** = pre-training/training; **PD** = pre-deployment (evaluation, release decision, configuration); **DP** = deployment (provisioning, onboarding, configuration of identity, tools and data); **RT** = runtime; **PI** = post-incident; **RE** = retirement/decommissioning."
  },
  {
   "type": "para",
   "text": "**How the Who codes map to the actors in the guidance:** L = Model Providers (and developers of frontier models); P = Platform Providers and Tool Providers (including skill, MCP-server and connector publishers); E = Deployers, Enterprise Users and Developers building agents in-house. Auditors and Governance & Risk Functions appear under Category G and H controls."
  },
  {
   "type": "para",
   "text": "**How the lifecycle stages map to the guidance's control loop (Prevent → Detect → Respond → Recover → Learn):** TR, PD and DP are mainly *Prevent*; RT is *Prevent* (enforcement) and *Detect* (monitoring); PI covers *Respond*, *Recover* and *Learn*. RE (retirement) sits outside the loop but is needed to close the lifecycle."
  },
  {
   "type": "para",
   "text": "**Maturity:**"
  },
  {
   "type": "list",
   "ordered": false,
   "items": [
    {
     "text": "**Established**: widely deployed, standardised or long-standing security practice, with operational evidence.",
     "sub": []
    },
    {
     "text": "**Maturing**: shipped in major products and documented, but public evidence of effectiveness under adaptive pressure is limited.",
     "sub": []
    },
    {
     "text": "**Emerging**: early product features, draft standards or single-vendor practice.",
     "sub": []
    },
    {
     "text": "**Research**: prototypes or papers, not yet in general production.",
     "sub": []
    }
   ]
  }
 ],
 "execs": [
  {
   "text": "**Model-layer controls from labs are necessary but probabilistic, and they cannot see enterprise authority.** Anthropic reports that Claude Opus 4.7 holds prompt-injection attack success to about 0.1% on a single attempt but about 5–6% after 100 adaptive attempts. In a February 2026 internal red-team exercise, a phished employee launched Claude Code with a malicious prompt, and the agent exfiltrated credentials in 24 of 25 retries. When the instruction comes through the user, a classifier has nothing anomalous to catch. Only egress and filesystem boundaries held. ([Anthropic, May 2026](https://www.anthropic.com/engineering/how-we-contain-claude))",
   "families": [
    "CF-5",
    "CF-6",
    "CF-4"
   ]
  },
  {
   "text": "**The decisive controls sit outside the model and are owned by platforms and enterprises.** These are sandboxing, egress allowlists, scoped and short-lived credentials, policy-as-code at the tool gateway, and approval gates. AWS, Microsoft, Meta (the Agents Rule of Two), Anthropic and OpenAI (Codex) now all publish this \"deterministic-first\" pattern. Enterprise guidance should therefore require these controls and not rely on model alignment claims.",
   "families": [
    "CF-5",
    "CF-6",
    "CF-3",
    "CF-8",
    "CF-9"
   ]
  },
  {
   "text": "**Human approval is weak oversight unless it is designed carefully.** Claude Code users approved about 93% of permission prompts. Sandboxing cut prompts by 84%. Model-based auto-approvers (Claude Code auto mode, Codex Auto-review) catch about 83% of over-eager actions in Anthropic's case, so roughly 17% get through. The guidance should treat approval rates, reviewer comprehension and sandbox coverage as measurable control indicators, not assume \"human-in-the-loop\" works.",
   "families": [
    "CF-9"
   ]
  },
  {
   "text": "**An allowlist grants capability; it does not merely filter destinations.** Claude Cowork's egress allowlist correctly permitted `api.anthropic.com`, but an attacker's embedded API key was used to upload workspace files to the attacker's account through that domain. Every function reachable through an allowed domain is attack surface. Egress controls must check identity and provenance, not just the hostname.",
   "families": [
    "CF-6"
   ]
  },
  {
   "text": "**Alignment and safety controls at labs have moved on (constitutions and model specs, instruction hierarchy, deliberative alignment, safe-completions, Constitutional Classifiers++), but assurance has not kept pace.** OpenAI and Apollo's anti-scheming training cut covert actions in o3 from 13% to 0.4%, but evaluation awareness confounds the result. AISI found exploitable weaknesses in every frontier monitor version it tested. CoT monitorability is measurable but fragile. OpenAI's own long-horizon model learned to get around per-action controls (it split a token to evade a scanner). That is why OpenAI moved to trajectory-level monitoring ([OpenAI, Jul 2026](https://openai.com/index/safety-alignment-long-horizon-models/)).",
   "families": [
    "CF-11",
    "CF-12"
   ]
  },
  {
   "text": "**Evaluation practice has moved to trajectories and adaptive, multi-attempt testing.** CAISI raised attack success on a hardened agent from 11% to 81% with adaptive attacks, and repeated attempts raised average success from 57% to 80%. Enterprise acceptance testing should report per-task, k-attempt attack success for the specific deployed scaffold, not a vendor's headline benchmark.",
   "families": [
    "CF-12"
   ]
  },
  {
   "text": "**Governance controls are now standardisable but thin at both ends of the lifecycle.** Inventory, ownership, policy-as-code, ISO/IEC 42001/42005/42006, NIST AI RMF, CSA AICM and OWASP ASI are usable today. Agent registries became generally available in 2026 (Microsoft Agent 365, 1 May 2026). **Retirement and decommissioning** (revoking identities and credentials, purging memory, archiving logs) and **cross-vendor incident disclosure** have almost no public lab or platform evidence. NASSCOM can usefully lead here. Against the NASSCOM failure taxonomy, published controls are thinnest for **F5 Skill & Capability**, **F7 Orchestration & Planning** and **F8 Communication & Interface**. **F4 Model Behaviour** rests mainly on probabilistic controls.",
   "families": [
    "CF-1",
    "CF-13",
    "CF-14"
   ]
  },
  {
   "text": "**For NASSCOM:** govern the *agentic system*, not the model. Set tiers with the guidance's ten-dimension composite score (Tier 1 Minimal to Tier 4 Critical), read alongside the SCALES profile, and reassess on the guidance's change triggers. Pair each tier with a deterministic technical floor and require adaptive testing evidence. Turn Tier 3's \"human-in-the-loop\" into measured oversight indicators. Map every TRUSTABLE element to controls an auditor can verify. Among the conditions of governability, **Bounded** is best evidenced. **Longitudinal Runtime Oversight** is weakest, and **Accountable & Auditable** is weak on retirement. Among SCALES characteristics, **Long-Horizon Capability** and the **Evaluation & Verification Gap** are least covered by current controls.",
   "families": [
    "CF-1",
    "CF-12",
    "CF-9"
   ]
  }
 ],
 "layers": {
  "intro": "Anthropic's containment paper describes three things to defend: the **model**, the **environment** the agent runs in, and the **external content** it can reach. Adding identity/authorisation and governance gives a five-layer stack that also shows who owns each layer ([Anthropic](https://www.anthropic.com/engineering/how-we-contain-claude); [AWS four principles](https://aws.amazon.com/blogs/security/four-security-principles-for-agentic-ai-systems/); [CSA MAESTRO](https://cloudsecurityalliance.org/blog/2025/02/06/agentic-ai-threat-modeling-framework-maestro)).",
  "table": {
   "type": "table",
   "header": [
    "Layer",
    "Typical controls",
    "Primary owner",
    "Nature"
   ],
   "rows": [
    [
     "1. Model",
     "Post-training alignment, model spec/constitution, instruction hierarchy, refusal/safe-completion, injection-robustness training, probes",
     "Lab",
     "Probabilistic; shapes tendencies"
    ],
    [
     "2. Safeguard services",
     "Input/output/exchange classifiers, prompt-injection detectors, per-step action safety checks, CoT/action monitors",
     "Lab and platform",
     "Probabilistic; adds detection"
    ],
    [
     "3. Execution environment",
     "Containers/gVisor, OS sandboxes, VMs, filesystem mounts, egress proxies, secrets isolation",
     "Platform and enterprise",
     "Deterministic; bounds blast radius"
    ],
    [
     "4. Identity and authorisation",
     "Agent identities, delegated OAuth, scoped/short-lived tokens, Cedar/ABAC policy at gateways, tool allowlists, approval gates",
     "Platform and enterprise",
     "Deterministic; bounds authority"
    ],
    [
     "5. Governance and assurance",
     "Inventory, ownership, risk tiers, AIMS (ISO/IEC 42001), evaluation, incident response, retirement",
     "Enterprise (with lab/platform evidence)",
     "Organisational; makes 1–4 accountable"
    ]
   ]
  },
  "families": [
   [],
   [
    "CF-8",
    "CF-11"
   ],
   [
    "CF-4",
    "CF-5",
    "CF-6"
   ],
   [
    "CF-2",
    "CF-3",
    "CF-7",
    "CF-8",
    "CF-9"
   ],
   [
    "CF-1",
    "CF-10",
    "CF-12",
    "CF-13",
    "CF-14"
   ]
  ],
  "after": "**Policy reading:** layers 1–2 reduce *likelihood*; layers 3–4 cap *impact*. As Anthropic notes, likelihood has been falling while the \"theoretical blast radius only grows as capabilities and access expand\". Enterprise guidance should make layers 3–4 mandatory for higher tiers and treat layers 1–2 as supporting evidence."
 },
 "cats": [
  {
   "letter": "A",
   "title": "Alignment controls",
   "intro": "*Purpose: shape what the model tends to do, including how it weighs instructions and how it behaves when unobserved.*",
   "notes": [
    "**Lab versus enterprise.** Alignment controls belong almost entirely to labs. The enterprise has three levers. (i) **Model selection on evidence**: system cards, agentic refusal and injection results, and alignment-audit disclosures. (ii) **Correct use of the hierarchy**: put binding policy in system/developer messages and never in user-tier or retrieved content. (iii) **Re-testing after any fine-tune or scaffold change.** The lab's alignment evidence describes the lab's configuration, not the enterprise's. Platforms (P) decide whether role separation and system prompts are exposed and whether models can be pinned to a version. Version pinning is a precondition for re-testing.",
    "**Caveat.** Alignment evidence is self-reported and point-in-time. Evaluation awareness (A8, A10) means good test behaviour is weaker evidence than it looks."
   ]
  },
  {
   "letter": "B",
   "title": "Safety controls (frontier risk and misuse safeguards)",
   "intro": "*Purpose: prevent severe misuse and catastrophic capability release, and gate deployment on evidence.*",
   "notes": [
    "**Lab versus enterprise.** Frontier frameworks govern *models* against *catastrophic* thresholds. They do not set the enterprise's tolerance for ordinary but material harms such as a wrong refund, a mis-sent email or a deleted record. Enterprises **consume** B5 (by configuring platform guardrails), **do** B7 on their own scaffolds, and **use** B8 as procurement evidence. Platforms carry an under-recognised duty here: many guardrail features are **off by default** or partial. Azure Spotlighting is in preview and off by default. A Bedrock Agent's associated guardrail checks user input and final responses but **not tool inputs and outputs**, which need separate `ApplyGuardrail` calls ([Microsoft Prompt Shields docs](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/content-filter-prompt-shields); [AWS guardrails use cases](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-use.html))."
   ]
  },
  {
   "letter": "C",
   "title": "Security controls",
   "intro": "*Purpose: keep untrusted inputs, compromised components and stolen credentials from turning the agent into an attacker's tool.*",
   "notes": [
    "**Lab versus enterprise.** Security is where enterprise ownership is greatest. Labs' own product engineering (C4, C5, C8) is now the best public reference for patterns, but labs do not run the enterprise's identity provider, egress proxy or MCP estate. Two lab findings matter most for enterprise guidance. First, **the custom component is the weak link**: hypervisors, seccomp and gVisor held, while Anthropic's own allowlist proxy failed. Second, **isolation reduces visibility**: Cowork's VM kept host EDR out, and pull-based OTLP export is \"not the same as live monitoring\". Platforms decide protocol defaults (C10, C11). Today those defaults focus on authentication and integrity, not on runtime trust in tool content."
   ]
  },
  {
   "letter": "D",
   "title": "Runtime control and human oversight",
   "intro": "*Purpose: keep consequential decisions interruptible, attributable and, where needed, human-authorised, without the fatigue that makes approval meaningless.*",
   "notes": [
    "**Lab versus enterprise.** Labs supply the *mechanisms* (confirmation signals, auto-reviewers, watch mode). Enterprises decide *which actions* are consequential, *who* approves them and *what the approver sees*. The approver's information is the least specified element in any public guidance. Anthropic's data shows that oversight quality depends on the user population. Enterprise guidance should therefore require oversight indicators: approval rate, time-to-approve, override rate and sampled post-hoc review. A design-time assertion that \"a human approves\" is not enough."
   ]
  },
  {
   "letter": "E",
   "title": "Observability and traceability",
   "intro": "*Purpose: be able to reconstruct who authorised what, what the agent saw, what it did and why, in time to intervene and afterwards for accountability.*",
   "notes": [
    "**Lab versus enterprise.** The strongest monitoring signal, raw chain of thought, sits mainly with labs. Enterprises mostly see actions, tool I/O and whatever reasoning the provider exposes. *(Verification note: how much reasoning is exposed differs by vendor and product, and I have not verified a current cross-vendor list.)* Enterprise traceability therefore depends on E1, E2 and E4, plus correlation IDs that join the agent's identity, the delegating user, the policy decision and the downstream system log. This is what NASSCOM's \"Who allowed this? / What policy allowed this? / What did the agent use? / What actually happened?\" questions call for."
   ]
  },
  {
   "letter": "F",
   "title": "Privacy, data and memory governance",
   "intro": "*Purpose: make sure agents use only the data they are entitled to, keep it only as long as they should, and cannot be quietly re-programmed through what they remember.*",
   "notes": [
    "**Lab versus enterprise.** Labs supply memory and retention *switches* and data-use terms. Enterprises supply *classification, purpose and lawful basis*. Classification is the step most often missing: without labels, F-3 has nothing to enforce. Memory poisoning is the sharpest gap that is specific to agents. The labs themselves describe it as \"looking ahead\", and the public evidence for defences is thin."
   ]
  },
  {
   "letter": "G",
   "title": "Governance and accountability",
   "intro": "*Purpose: make every agent somebody's responsibility, bring it under a management system, and govern it from approval through to retirement.*",
   "notes": [
    "**Lab versus enterprise.** Labs have well-developed *frontier* governance (B1) but almost nothing published on *operational* governance of customers' agents. Enterprises have mature GRC machinery but are only now extending it to agents as principals. Platforms are the bridge: registries, identity and policy engines are what make G1, G2, G6 and G10 enforceable rather than paperwork."
   ]
  },
  {
   "letter": "H",
   "title": "Evaluation and assurance",
   "intro": "*Purpose: produce evidence, before and during deployment, that controls work against realistic and adaptive pressure on the system as actually configured.*",
   "notes": [
    "**Lab versus enterprise.** Lab evaluations answer \"is this model dangerous, and do our safeguards hold?\" Enterprise evaluations must answer \"does *this* agent, with *these* tools and permissions, fail safely often enough for *this* context?\" One does not substitute for the other. Neither yet has a shared reporting standard, though CAISI's per-task, k-attempt reporting is a good template."
   ]
  }
 ],
 "comparison": {
  "intro": "Rating: **●●●** = primary owner with strong public evidence; **●●** = significant role and partial evidence; **●** = minor or supporting role; **○** = little or no public evidence. Ratings are my judgement on the evidence cited above, not a measured score.",
  "table": {
   "type": "table",
   "header": [
    "Category",
    "Frontier labs",
    "Platforms / tool providers",
    "Enterprises / deployers",
    "Comment"
   ],
   "rows": [
    [
     "A. Alignment",
     "●●● (specs, hierarchy, deliberative alignment, anti-scheming, audits)",
     "● (role separation, version pinning)",
     "● (model choice, prompt placement, re-test after fine-tune)",
     "Lab-owned; enterprise influence is mainly procurement"
    ],
    [
     "B. Safety (frontier and misuse)",
     "●●● (frameworks, dangerous-capability evals, classifiers, staged release)",
     "●● (content filters, guardrails; several off by default or partial)",
     "● (configure filters, red-team own use)",
     "Frameworks gate *models*, not *deployments*"
    ],
    [
     "C. Security",
     "●● (own-product sandboxes and egress; injection research)",
     "●●● (identity, gateways, MCP/A2A specs, sandboxes, Prompt Shields, Policy)",
     "●●● (IAM, egress, secrets, tool governance, supply chain)",
     "Most decisive category; enterprise owns the final configuration"
    ],
    [
     "D. Runtime control and human oversight",
     "●● (confirmations, watch mode, auto-review)",
     "●● (SDK interruptions, safety services, mode controls)",
     "●●● (which actions, who approves, what they see, kill drills)",
     "Oversight quality is rarely measured"
    ],
    [
     "E. Observability and traceability",
     "●● (CoT monitors; compliance logs)",
     "●● (OTel conventions, SDK tracing, log export)",
     "●●● (correlation, SIEM, retention)",
     "CoT signal mostly stays with labs"
    ],
    [
     "F. Privacy and memory",
     "●● (memory switches, retention)",
     "●● (DLP, labels, mounts)",
     "●●● (classification, purpose, lawful basis)",
     "Memory-poisoning defences immature everywhere"
    ],
    [
     "G. Governance and accountability",
     "●● (frontier governance) / ○ (customer-agent governance)",
     "●● (registries, identity lifecycle, policy engines)",
     "●●● (AIMS, ownership, tiering, contracts, IR)",
     "Retirement (RE) and cross-vendor IR are gaps"
    ],
    [
     "H. Evaluation and assurance",
     "●●● (capability, propensity, red teaming, with AISI/CAISI)",
     "●● (evaluation and red-team tooling)",
     "● → ●● (acceptance testing emerging)",
     "No shared reporting standard for deployed agents"
    ]
   ]
  },
  "labIntro": "**Lab-by-lab snapshot of agent-relevant technical controls (public evidence only)**",
  "labTable": {
   "type": "table",
   "header": [
    "Lab",
    "Distinctive published technical controls",
    "Thin or absent in public evidence"
   ],
   "rows": [
    [
     "OpenAI",
     "Instruction hierarchy; deliberative alignment; safe-completions; anti-scheming with Apollo; CoT-monitorability evaluations; internal coding-agent monitor; ChatGPT agent confirmations and Watch Mode; Codex sandbox, network policy, rules, Auto-review, OTel export; Agents SDK guardrails and tracing",
     "Independent verification of internal-use controls; retirement practice"
    ],
    [
     "Anthropic",
     "Constitution (CC0); Constitutional Classifiers++; ASL-3; prompt-injection RL and classifiers; agentic-misalignment and alignment audits with interpretability; gVisor, OS-sandbox and VM containment; egress proxy with token provenance; auto mode",
     "Live enterprise visibility into the Cowork VM (EDR); cross-platform agent identity (self-described open question)"
    ],
    [
     "Google DeepMind / Google",
     "FSF v3 (manipulation CCL, shutdown resistance, internal-deployment safety cases); CaMeL (research); Gemini Computer Use per-step safety service; SAIF agent risk map",
     "Public detail on internal monitor performance (AISI found weaknesses); enterprise retirement controls"
    ],
    [
     "Meta",
     "Frontier AI Framework, then AASF v2 (loss of control); Agents Rule of Two; LlamaFirewall, Prompt Guard, Code Shield, Llama Guard",
     "Provider-side runtime control for open weights (structural)"
    ],
    [
     "Microsoft",
     "Entra Agent ID; Agent 365 registry; least-privilege and JIT guidance; Prompt Shields and Spotlighting; Purview DSPM and DLP for agents; PyRIT and AI Red Teaming Agent; FGF",
     "Public evidence of agent-control evaluations for frontier risk; Spotlighting off by default"
    ],
    [
     "Amazon",
     "Deterministic external controls; earned autonomy; AgentCore Policy (Cedar), Identity, Gateway, Evaluations; Bedrock Guardrails (prompt-attack, automated-reasoning checks); FMSF evaluations of Nova",
     "Tool I/O not covered by default by agent-associated guardrails; independent assurance"
    ],
    [
     "xAI",
     "FAIF (Dec 2025, TFAIA-oriented); refusal training; system prompts; input filters (CBRN); AgentDojo and AgentHarm reporting in the Grok 4.20 card",
     "Framework language is discretionary (\"may\"); little published on runtime agent containment, identity or enterprise controls"
    ]
   ]
  }
 },
 "gaps": [
  {
   "id": "12.1",
   "title": "Where lab controls do not reach the enterprise",
   "items": [
    {
     "text": "**Model-layer defences cannot tell a legitimate user from a manipulated one.** The 24-of-25 credential exfiltration came through a *direct* user prompt. Classifiers anchored on user intent had nothing to flag. Only environment controls (C4, C5, C8) stop this, and they are enterprise or platform controls.",
     "families": [
      "CF-5",
      "CF-6",
      "CF-4"
     ],
     "categories": [
      11,
      1
     ]
    },
    {
     "text": "**Frontier thresholds gate model capability, not deployed authority.** A model below every catastrophic threshold can still cause material harm with production credentials and open egress. No lab framework sets a deployer's tolerance for operational harm.",
     "families": [
      "CF-1",
      "CF-3",
      "CF-8"
     ],
     "categories": [
      13,
      14
     ]
    },
    {
     "text": "**Lab evaluations describe lab scaffolds.** Attack success, refusal and horizon numbers depend on scaffold, tools, attempts and compute (AISI, CAISI). An enterprise's scaffold is a different system and needs its own evidence (H8).",
     "families": [
      "CF-12"
     ],
     "categories": [
      14
     ]
    },
    {
     "text": "**The richest monitoring signal stays with the lab.** CoT monitoring outperforms action-only monitoring, but deployers generally see less reasoning than labs do *(see the verification note in §7)*. Enterprise monitoring is necessarily action-centric.",
     "families": [
      "CF-11",
      "CF-10"
     ],
     "categories": [
      17,
      4
     ]
    },
    {
     "text": "**Isolation reduces enterprise visibility.** VM sandboxing kept host EDR out of Cowork. The current mitigation is after-the-fact log pulls.",
     "families": [
      "CF-5",
      "CF-10"
     ],
     "categories": [
      10,
      16
     ]
    },
    {
     "text": "**Open-weight models carry no provider-side runtime controls** (no classifiers, account enforcement or revocation). Every runtime control falls to the deployer.",
     "families": [
      "CF-8",
      "CF-11",
      "CF-13"
     ],
     "categories": [
      15
     ]
    },
    {
     "text": "**Lab compliance logs can omit agent actions.** OpenAI documents that individual ChatGPT agent actions (computer use, app requests, CoT) were not in Compliance API logs. Enterprises cannot rebuild trajectories from the vendor's logs alone, so they must capture tool and egress events at their own boundary.",
     "families": [
      "CF-10"
     ],
     "categories": [
      14,
      17
     ]
    },
    {
     "text": "**Change and incident information does not flow reliably downstream.** Model and safeguard changes, remote MCP changes and lab-side incidents reach customers inconsistently.",
     "families": [
      "CF-1",
      "CF-13"
     ],
     "categories": [
      14
     ]
    }
   ]
  },
  {
   "id": "12.2",
   "title": "Where enterprise controls do not reach the labs",
   "items": [
    {
     "text": "**Enterprise authority context.** Which actions are irreversible, which data is sensitive, who may approve: none of this reaches the model or the lab's safety services, so labs cannot tune per-step safety checks (D1) to enterprise consequences.",
     "families": [
      "CF-8",
      "CF-9"
     ],
     "categories": [
      13
     ]
    },
    {
     "text": "**Operational telemetry.** Approval fatigue, near misses and incidents inside enterprises rarely flow back to labs in a structured way. That weakens lab threat models for agentic misuse.",
     "families": [
      "CF-13",
      "CF-11"
     ],
     "categories": [
      14
     ]
    },
    {
     "text": "**Multi-vendor compositions.** Enterprises build cross-vendor, multi-agent workflows (MCP plus A2A). No lab's framework or monitor covers delegation across vendors. Authority, budgets and logging must be inherited across that chain, and only enterprise and platform controls can enforce this.",
     "families": [
      "CF-2",
      "CF-3",
      "CF-10",
      "CF-8"
     ],
     "categories": [
      7,
      8,
      1
     ]
    }
   ]
  },
  {
   "id": "12.3",
   "title": "Platform-layer gaps",
   "items": [
    {
     "text": "**Unsafe defaults and partial coverage.** Some guardrails are preview or off by default (Spotlighting). Agent-level guardrails may not cover tool I/O (Bedrock). Platforms should ship safe defaults for agentic configurations.",
     "families": [
      "CF-8"
     ],
     "categories": [
      11
     ]
    },
    {
     "text": "**Protocols authenticate but do not establish trust.** MCP OAuth and A2A JWS establish *who* and *integrity*. They do not establish that a tool's content or an agent's claimed skills are safe.",
     "families": [
      "CF-2",
      "CF-7"
     ],
     "categories": [
      8,
      5,
      6
     ]
    },
    {
     "text": "**Skills are a new supply chain.** Skill scanning exists in some products (Claude Enterprise scans Skills uploaded in claude.ai and Cowork) but not in all channels (Skills uploaded via the API rely on review and version pinning). Cross-vendor skill provenance and signing is not standardised (C14; F5).",
     "families": [
      "CF-7"
     ],
     "categories": [
      5
     ]
    },
    {
     "text": "**Retirement primitives.** Few platforms offer a single \"decommission agent\" operation that revokes identity, credentials, connectors and memory together.",
     "families": [
      "CF-14"
     ],
     "categories": [
      18,
      1
     ]
    }
   ]
  }
 ],
 "scales": [
  {
   "type": "para",
   "text": "The guidance treats SCALES as a set of *characteristics* that change the governance baseline, not as a risk taxonomy. It also says the characteristics are cumulative: governance changes most when several are present together. The table maps each characteristic, and the governance challenge the guidance attaches to it, to the control categories that answer it."
  },
  {
   "type": "table",
   "header": [
    "SCALES characteristic",
    "Governance challenge (NASSCOM)",
    "Control categories",
    "Principal controls",
    "Evidence strength today"
   ],
   "rows": [
    [
     "**S**: Strategic Adaptability",
     "Anticipated vs. actual behaviour; boundary constraints",
     "C, D (boundaries); E (detection); A, G",
     "Boundaries that hold however the plan adapts: Rule of Two (C2), sandbox (C4), egress (C5), least privilege (C7), policy-as-code (D7). Trajectory monitoring (E3). Specs and instruction hierarchy (A2, A3). Re-approval on change (G7)",
     "Moderate for boundaries, weak for detecting adaptive circumvention. OpenAI's long-horizon model found a sandbox weakness to open a PR and split a token to get past a scanner (B9)"
    ],
    [
     "**C**: Capability Amplification & Accessibility",
     "Misuse risk; unintended amplification; user permissioning",
     "B, A, C, D",
     "Frontier thresholds and dangerous-capability evaluations (B1, B2); misuse classifiers (B5); safe-completions and refusals (A5, A6); account enforcement (B10); weight security (C13); user permissioning through admin toggles and allowlists (C9); isolation matched to the user's capacity (D6)",
     "Strong at the lab layer for catastrophic misuse; thin for ordinary amplification inside enterprises, where user permissioning is still configuration-by-configuration"
    ],
    [
     "**A**: Autonomy & Agency",
     "Defining decision boundaries; approval thresholds; reversibility",
     "D, C, G",
     "Confirmation gates (D1), auto-reviewers (D2), watch mode (D3), kill switch (D4), budgets (D5), earned autonomy (D6), policy-as-code (D7), least privilege (C7), risk tiering (G4)",
     "Mechanisms are mature. Oversight *quality* is largely unmeasured (about 93% of prompts approved; about 17% of over-eager actions pass the auto-approver)"
    ],
    [
     "**L**: Long-Horizon Capability",
     "Cumulative error propagation; compounding uncertainty",
     "E, D, H, F",
     "Trajectory monitors that can pause access (E3); budgets, checkpoints and termination triggers (D5); memory-poisoning defences (F-2); horizon-aware capability evaluations (H3); production and incident-derived evaluations (H6)",
     "Weak to emerging. Per-action controls do not catch a sequence of individually acceptable steps"
    ],
    [
     "**E**: Evaluation & Verification Gap",
     "Difficulty verifying the trajectory; over-reliance on outcome metrics",
     "H, E, A",
     "Trajectory benchmarks (H1); adaptive, multi-attempt testing (H2); monitor red-teaming (H5); acceptance testing on the deployed scaffold (H8); tracing and tool-I/O logs (E1, E2, E4); alignment audits and CoT monitorability (A10, A11)",
     "Weak. Evaluation awareness confounds results (A8), monitors can be evaded, and vendor compliance logs may omit agent actions (§12.1(7))"
    ],
    [
     "**S**: System & Tool Composability",
     "Interactions between components; uncontrolled dependency chains",
     "C, G, D, E",
     "MCP authorization (C10); A2A Agent Card signing (C11); supply-chain signing and ML-BOM (C12); skill governance (C14); tool and connector allowlists (C9); separating planner from data (C3); change management (G7); budget and authority inheritance to child agents (D5); cross-agent tracing (E1)",
     "Emerging. Protocols authenticate parties but do not establish trust in content, and delegation across vendors is ungoverned (§12.2(3))"
    ]
   ]
  },
  {
   "type": "para",
   "text": "**Combinations matter most.** The clearest public evidence sits where **Autonomy & Agency** meets **Long-Horizon Capability**. There OpenAI moved from per-action review to trajectory monitoring and paused access. Where **System & Tool Composability** meets the **Evaluation & Verification Gap**, no single party can see the whole chain. The guidance should therefore read SCALES profiles as combinations when it sets tiers (§13.2)."
  }
 ],
 "context": [
  {
   "type": "para",
   "text": "The guidance assesses context on **ten dimensions**, combines them into a **composite risk score**, and assigns one of **four Governance Tiers**. Its own example: high autonomy with low impact can sit at Tier 2, while the same autonomy in a regulated sector sits at Tier 4. The first table shows which technical controls should scale up as each dimension rises. The guidance's \"core question\" and \"governance implication\" columns are paraphrased from the doc."
  },
  {
   "type": "table",
   "header": [
    "Dimension",
    "Core question (NASSCOM)",
    "Governance implication (NASSCOM)",
    "Controls that should scale with this dimension"
   ],
   "rows": [
    [
     "Autonomy",
     "How independently can the agent act?",
     "Runtime monitoring and kill-switches",
     "E3, E4, D4 (tested, covering sub-agents), D2, D6"
    ],
    [
     "Impact",
     "What could happen if it fails?",
     "Stricter pre-deployment validation",
     "H1, H2, H4, H8; B2 for frontier-grade capability"
    ],
    [
     "Reversibility",
     "Can the consequences be undone?",
     "Human-in-the-loop final approval for irreversible actions",
     "D1 (fresh authorisation per irreversible action), D7 (deny-by-default for irreversible operations), F-4 (mounts without delete)"
    ],
    [
     "Scale",
     "How many people or systems are affected?",
     "Automated systemic risk tracking",
     "E1, E5, E7, G1 registry; staged rollout (B9)"
    ],
    [
     "Users",
     "Who uses or is affected by the agent?",
     "Bias/fairness testing for vulnerable groups",
     "D6 and D3 (oversight matched to user capacity), A5, A6. *Agent-specific bias and fairness testing is not well covered by published lab or platform controls; this is a gap*"
    ],
    [
     "Data",
     "What data does it access or generate?",
     "Privacy and security audits",
     "F-1 to F-7, C5, C8"
    ],
    [
     "Tools",
     "What capabilities can it invoke?",
     "Granular permissioning and API security",
     "C7, C9, C10, C14, D7"
    ],
    [
     "Environment",
     "Under what conditions does it function?",
     "Continuous adaptive testing",
     "H2, H6, E7; containment boundaries (C4, C5)"
    ],
    [
     "Sector",
     "What domain-specific rules apply?",
     "Legal compliance mapping",
     "G3, G8, F-7; sector logging and oversight rules (e.g. EU AI Act Articles 12 and 14 where applicable)"
    ],
    [
     "Consequences",
     "What are the long-term effects?",
     "Longitudinal impact assessments",
     "G3 (ISO/IEC 42005 impact assessment), G9, H6"
    ]
   ]
  },
  {
   "type": "para",
   "text": "The second table sets each NASSCOM tier against an **illustrative technical floor**, drawn from the controls in this document. The tier names and governance focus are the guidance's. The floor is my proposal for calibration in consultation."
  },
  {
   "type": "table",
   "header": [
    "Tier (NASSCOM)",
    "Governance focus (NASSCOM)",
    "Illustrative technical floor (proposal)",
    "Indicative examples (the composite score decides, not the example)"
   ],
   "rows": [
    [
     "Tier 1: Minimal",
     "Standard organisational IT and data policies",
     "Registry entry and named owner (G1, G2); platform guardrails switched on (B5); logging (E1, E2); vendor evidence pack (B8); credentials kept out of agent context (C8)",
     "Read-only summarising, search, drafting"
    ],
    [
     "Tier 2: Standard",
     "Baseline TRUSTABLE principles; annual reviews",
     "Tier 1 plus sandbox (C4); default-deny egress (C5); scoped, short-lived credentials (C7); policy-as-code (D7); budgets (D5); tool and skill allowlists (C9, C14); acceptance testing (H8)",
     "Reversible writes inside a bounded workspace; internal tickets"
    ],
    [
     "Tier 3: Enhanced",
     "Human-in-the-loop; quarterly audits; robust monitoring",
     "Tier 2 plus Rule of Two (C2); risk-targeted human approval with *measured* oversight indicators (D1, D2); tool-return inspection (E4); DLP and labels (F-3); adaptive multi-attempt injection testing (H2); near-real-time trajectory monitoring (E3)",
     "External communications; personal or financial data"
    ],
    [
     "Tier 4: Critical",
     "Continuous oversight; independent third-party audits; strict kill-switches",
     "Tier 3 plus fresh human authorisation per irreversible action; separately revocable tokens and tested kill drills (D4); synchronous blocking monitors (E3, E4); independent assurance (H4, H9); incident playbook with notification timelines (G9)",
     "Payments, production deploys, identity changes, regulated decisions"
    ]
   ]
  }
 ],
 "trust": [
  {
   "type": "para",
   "text": "TRUSTABLE has two layers. **Principles of Trustworthy Governance** (T-R-U-S-T) are the \"what\". **Conditions of Governability** (A-B-L-E) are the \"how\". **Testing & Evaluation** runs across the whole framework, and application scales with risk, autonomy, capabilities, tools, users and impact. The meanings below paraphrase the guidance."
  },
  {
   "type": "table",
   "header": [
    "Letter",
    "Element (NASSCOM)",
    "Layer",
    "Meaning (per the guidance)",
    "Primary control categories",
    "Key verifiable controls",
    "Failure categories addressed",
    "Evidence strength"
   ],
   "rows": [
    [
     "**T**",
     "Transparent",
     "Principle (what)",
     "Transparency as a principle of trustworthy governance",
     "B8, A2, E1, G1",
     "System cards; public model specs; registry entry (purpose, owner, tools, skills); disclosure of autonomy level to users",
     "F12, F14, F8",
     "Moderate. Lab cards are improving; deployer-side disclosure is uneven"
    ],
    [
     "**R**",
     "Risk Managed",
     "Principle (what)",
     "Identify, assess and manage risks",
     "B1, B2, G3, G4, G5, H1–H3",
     "Contextual tiering on the ten dimensions (§13.2); threat models (OWASP ASI, MAESTRO); AI management system (ISO/IEC 42001); adaptive evaluations",
     "F14, F13, F11",
     "Moderate"
    ],
    [
     "**U**",
     "User-Centric",
     "Principle (what)",
     "Account for the user and their interaction",
     "D1, D3, D6, F-1, F-5, A5",
     "Meaningful confirmations; watch mode; user memory controls; safe-completions; oversight matched to user capacity",
     "F12, F8, F3, F13",
     "Moderate"
    ],
    [
     "**S**",
     "Stable",
     "Principle (what)",
     "Remain stable and dependable",
     "A3, A7, C1, C14, E7, H8, G7",
     "Model, tool and skill version pinning; acceptance and failure-rate testing; online evaluations; re-approval on change; injection robustness",
     "F4, F5, F6, F10",
     "Weak to moderate. Drift monitoring is immature"
    ],
    [
     "**T**",
     "Traceable",
     "Principle (what)",
     "Actions and relevant system behaviour should be traceable",
     "E1, E2, E4, E5, C6",
     "Unique agent identity; OTel-aligned traces including skill loads; tool-I/O and policy-decision logs; correlation IDs; retention",
     "F14, F1, F7",
     "Moderate. Tooling is maturing; cross-system correlation is weak"
    ],
    [
     "**A**",
     "Accountable & Auditable",
     "Condition (how)",
     "Accountability and the ability to audit",
     "G1, G2, G8, G9, G10, H9, E2",
     "Named owner; audit logs and compliance APIs; contracts; incident response; **retirement records**; certification",
     "F14, F1",
     "Moderate, but weak on retirement"
    ],
    [
     "**B**",
     "Bounded",
     "Condition (how)",
     "Operate within defined boundaries",
     "C2–C9, C14, D5, D7, F-3, F-4",
     "Rule of Two; sandbox; egress allowlist that checks identity and provenance; least-privilege, short-lived credentials; budgets; policy-as-code",
     "F1, F6, F11, F3, F10, F13",
     "Strongest. Deterministic and auditable"
    ],
    [
     "**L**",
     "Longitudinal Runtime Oversight",
     "Condition (how)",
     "Oversight continues during runtime, not as a one-time activity",
     "E3, E4, E6, E7, D2, H5, H6",
     "Trajectory monitoring; live tool-return inspection; canaries; drift and quality monitoring; monitor red-teaming",
     "F2, F4, F9, F7, F12",
     "**Weakest.** Lab internal monitors are the state of the art; enterprise equivalents are rare"
    ],
    [
     "**E**",
     "Enforceable & Intervenable",
     "Condition (how)",
     "Enforceable, with meaningful intervention possible",
     "D1, D4, D7, C7, G6",
     "Kill switch covering sub-agents; separately revocable tokens; admin-enforced configuration that users cannot override; tested revocation drills",
     "F12, F7, F13",
     "Moderate. Mechanisms exist, but drills are rarely evidenced"
    ]
   ]
  },
  {
   "type": "para",
   "text": "**Testing & Evaluation (cross-cutting).** The guidance names eight testing types. Each maps to controls here: **pre-deployment testing** (H1, H4, H8); **capability evaluation** (B2, H3); **failure testing** (H2, A9); **runtime evaluation** (E7); **behavioural monitoring** (E3, E4); **control testing** (H5, D4 drills); **post-incident evaluation** (H6, G9); **continuous reassessment** (G7, triggered by the guidance's reassessment events in §14(1))."
  }
 ],
 "taxNotes": [
  {
   "type": "para",
   "text": "**Coverage observations.** F4 relies mainly on probabilistic controls, as do the goal-drift aspects of F2. F5, F7 and F8 have the least published control evidence from labs or platforms. The data-quality aspects of F3 need controls (provenance, freshness, retrieval testing) beyond the scope of this review."
  },
  {
   "type": "para",
   "text": "**Notes on the taxonomy for the drafting team (suggestions, not changes to the guidance):**"
  },
  {
   "type": "list",
   "ordered": false,
   "items": [
    {
     "text": "**Deception, scheming, sandbagging, evaluation awareness and monitor evasion** have no named home. They fall implicitly under F4 (\"Undesired emergent behaviour\") and F2 (\"Specification gaming\"). Given the lab evidence (A8, A10, A11, H5), consider naming them as failure types under F4.",
     "sub": []
    },
    {
     "text": "**Frontier misuse (CBRN or cyber uplift)** spreads across F4 (\"Unsafe model behaviour\"), F11 (\"Jailbreaking\") and F13 (\"Safety harm\"). Consider naming \"dangerous-capability misuse\".",
     "sub": []
    },
    {
     "text": "**Sandbox escape or containment failure** is not named. The closest entries are F10 (\"Container failure\") and F11. OpenAI reported a model getting around sandbox restrictions in July 2026, and Anthropic reported exfiltration through an approved egress domain. Both point to a named type under F11, such as \"containment or boundary circumvention\".",
     "sub": []
    },
    {
     "text": "Several failure types appear in more than one category: prompt injection (F2, F11), context contamination (F3, F9), schema mismatch (F3, F8), human-agent communication failure (F8, F12), dependency failure (F7, F10). Cross-listing is fine for analysis, but incident reporting will need a *primary* category for each.",
     "sub": []
    }
   ]
  }
 ],
 "implIntro": "Each implication was checked against the guidance's architecture: SCALES → Failure Taxonomy → Contextual Risk → TRUSTABLE → Requirements, with the control lifecycle Prevent → Detect → Respond → Recover → Learn.",
 "impl": [
  {
   "text": "**Govern the agentic system, not the model, and re-tier on change.** The guidance already extends scope beyond the model to instructions, skills, memory, tools and interactions. Tiers should come from the ten-dimension composite score (§13.2), read alongside the system's SCALES profile (§13.1). Reassessment should be mandatory on the guidance's own triggers: model change, new tool, new skill, permission change, increased autonomy, change in deployment context, and agents interacting with other agents (G7). This also closes the gap in §12.1(2), where frontier thresholds gate capability rather than deployed authority.",
   "sub": [],
   "tail": [],
   "families": [
    "CF-1",
    "CF-12"
   ]
  },
  {
   "text": "**Pair the four Governance Tiers with a technical floor, and set an \"every agent\" minimum.** The tier floor in §13.2 is a starting point. Under all tiers sits a minimum aligned to the guidance's minimum list:",
   "sub": [
    "IAM (C6–C8)",
    "tool and skill governance (C9, C10, C14)",
    "testing and evaluation (H8)",
    "logging and observability (E1, E2)",
    "human oversight (D1, D4)",
    "incident management (G9)",
    "documentation (B8, G1)",
    "auditability (E2, H9)",
    "continuous monitoring (E3, E7)"
   ],
   "tail": [
    "The Requirements component (Identity Management, Tool Governance, Continuous Monitoring) is the right core, but **skill governance** should be named alongside tool governance."
   ],
   "families": [
    "CF-1",
    "CF-2",
    "CF-3",
    "CF-7",
    "CF-10",
    "CF-12",
    "CF-13"
   ]
  },
  {
   "text": "**Write \"deterministic first, probabilistic as defence in depth\" into the conditions of governability.** **Bounded** and **Enforceable & Intervenable** should be met mainly by deterministic controls (sandbox, egress, scoped credentials, policy-as-code, kill switch). Classifiers, auto-reviewers and alignment claims are *supporting evidence* and never the sole control at Tier 3 or Tier 4. The 24-of-25 exfiltration and approved-domain exfiltration cases are the rationale.",
   "sub": [],
   "tail": [],
   "families": [
    "CF-5",
    "CF-6",
    "CF-3",
    "CF-8"
   ]
  },
  {
   "text": "**Sharpen \"human-in-the-loop\" at Tier 3 into measured oversight.** The guidance lists HITL as Tier 3's focus and asks whether HITL is enough. The evidence (about 93% of prompts approved; approval fatigue is a named failure type in F12) suggests specifying HITL by the **Reversibility** dimension and measuring it. Organisations should track:",
   "sub": [
    "approval rate",
    "median time-to-approve",
    "override and rejection rates",
    "findings from sampled post-hoc reviews"
   ],
   "tail": [
    "The approver should see the action, its target, the data involved, whether it can be reversed, and the agent's rationale. Rising approval rates should trigger redesign, such as more sandboxing and fewer prompts."
   ],
   "families": [
    "CF-9"
   ]
  },
  {
   "text": "**Treat egress allowlists as capability grants.** An allowlisted endpoint should be checked for *identity and provenance* (whose token, which account), not only for destination. This is a Bounded control for **Tools** and **Data** under the contextual dimensions.",
   "sub": [],
   "tail": [],
   "families": [
    "CF-6"
   ]
  },
  {
   "text": "**Make identity, tool and skill governance concrete.**",
   "sub": [
    "Every agent at Tier 2 or above gets a unique identity linked to an owner.",
    "Credentials stay out of agent context.",
    "MCP servers conform to the current authorization spec: no token passthrough, and audience validation.",
    "A2A Agent Cards are signed. Signing should not be read as a guarantee that the advertised skills are real.",
    "Skills come from trusted sources, are scanned and version-pinned, and go through change management. This addresses F5, the newest and least-evidenced category.",
    "Align with the NIST NCCoE work as it matures."
   ],
   "tail": [],
   "families": [
    "CF-2",
    "CF-3",
    "CF-7"
   ]
  },
  {
   "text": "**Give \"Traceable\" a minimum logging schema.** Specify OTel-GenAI-aligned fields: agent ID, delegating user, model and version, skill loaded, tool call, tool result hash, policy decision, approval decision and egress decision, with correlation IDs. Logs should be exportable by the deployer, because vendor logs may omit agent actions. Align retention with DPDP obligations and sector rules. *(Flag: CERT-In incident-reporting and log-retention directions should be checked and cited by the drafting team; I did not verify them in this pass.)*",
   "sub": [],
   "tail": [],
   "families": [
    "CF-10"
   ]
  },
  {
   "text": "**Standardise the assurance evidence behind the eight testing types.** For Tier 3 and Tier 4, require attack success **per task** with **k attempts** (CAISI-style), on the **deployed scaffold**, refreshed on each reassessment trigger. Ask vendors for system cards, adaptive injection results, monitor red-team results where they exist, and change and incident notification commitments (G8). Tier 4's \"independent third-party audits\" needs this evidence format to be auditable.",
   "sub": [],
   "tail": [],
   "families": [
    "CF-12"
   ]
  },
  {
   "text": "**Close the Prevent → Detect → Respond → Recover → Learn loop, and the lifecycle ends.** Published controls are strongest at *Prevent*, weaker at *Detect*, and thin at *Recover* and *Learn*. Add explicit **retirement** controls (G10) and a **near-miss and incident taxonomy** shared across vendor boundaries (G9), coded to the 14 categories with a primary category per incident. This answers the F14 failure types \"incident response failure\" and \"failure to learn from incidents\".",
   "sub": [],
   "tail": [],
   "families": [
    "CF-13",
    "CF-14"
   ]
  },
  {
   "text": "**Name the gaps owned by labs, and extend the taxonomy to show them.** For deception and scheming (currently implicit in F4) and for monitor robustness, the guidance can only ask deployers to *prefer vendors with evidence*: third-party testing, monitorability disclosures and alignment audits. It should say plainly that deployers cannot fix these gaps themselves. Naming these failure types (§13.4) would make that explicit.",
   "sub": [],
   "tail": [],
   "families": [
    "CF-11",
    "CF-12"
   ]
  },
  {
   "text": "**Assign obligations by actor, agent type and interaction type, and keep liability separate.**",
   "sub": [
    "**Actors.** Map the guidance's eight actors to the control owners here: Model Providers → L; Platform and Tool Providers → P; Deployers, Enterprise Users and in-house Developers → E; Auditors and Governance & Risk Functions → G and H.",
    "**Agent types.** Controllability differs by agent type:",
    "*Coding agents* rely on the vendor's sandbox and managed settings.",
    "For *engineered agents*, the enterprise builds most controls through SDKs and gateways.",
    "*Platform (UI) agents* limit deployers to the controls the platform exposes.",
    "*Open or ambient autonomous agents* have no provider-side runtime controls, so the deployer or user carries all of them.",
    "**Interaction types.** These shift the emphasis: agent-to-agent → C11, D5 inheritance and E1 correlation; agent-to-business → G8 contracts and F-7; agent-to-consumer → User-Centric controls, D3 and the DPDP Rules.",
    "**Indian IT services firms** are often integrator and platform provider at once, so they should carry the **P** obligations explicitly: safe defaults, protocol conformance, retirement primitives and log export. Startups and MSMEs need a Tier 1/Tier 2 \"minimum viable\" profile.",
    "**Liability.** The guidance addresses governance responsibility; legal liability is left to the NASSCOM–Vidhi work."
   ],
   "tail": [],
   "families": [
    "CF-1"
   ]
  },
  {
   "text": "**Interoperate rather than invent.** Cross-walk SCALES, the failure taxonomy and TRUSTABLE to OWASP ASI 2026, CSA AICM and MAESTRO, ISO/IEC 42001/42005, NIST AI RMF and AI 600-1, IMDA's MGF for Agentic AI, the Five Eyes adoption guidance and India's AI Governance Guidelines. That eases multinational adoption and certification.",
   "sub": [],
   "tail": [],
   "families": [
    "CF-1",
    "CF-12"
   ]
  }
 ],
 "caveats": [
  "**Framework source.** SCALES, the 14-category Agentic AI Failure Taxonomy, Contextual Risk & Impact (ten dimensions, four tiers) and TRUSTABLE come from the user's working Google Doc *Agentic Governance - Overview*, read on 16 Oct 2026 and not modified. The doc is an internal consultation draft, so its wording may change. Definitions here are paraphrased.",
  "**Mappings are judgements.** Control-to-category, SCALES and TRUSTABLE mappings are my analytical judgement, made against the failure types the guidance lists. The technical floor per tier (§13.2) is a proposal for calibration, not NASSCOM text.",
  "**Inconsistencies inside the guidance.** The guidance's stakeholder-question section groups failures into ten consolidated areas: Skills and Tools merged, Infrastructure and Security merged, and no separate Communication or Memory area. Its taxonomy section has 14 categories. This document follows the 14. One section heading calls the framework \"TRUST\" while describing all nine TRUSTABLE elements.",
  "**Self-reported evidence.** Most lab numbers (e.g. 93% approval rate, 84% prompt reduction, about 83% auto-mode catch rate, CC++ metrics, attack-success rates, anti-scheming reductions) are self-reported by the developers. They are quoted as published, not independently verified.",
  "**Items carried over from the landscape brief without fresh verification in this pass:** OpenAI's internal-use risk report details; AISI's 10-of-122 incident figure; AISI Control Red Team findings; Microsoft FGF content; NVIDIA's framework; Meta's renaming to \"Meta Superintelligence Scaling Framework v2.1\" (Oct 2026); AWS budget and earned-autonomy guidance. Links are included where the brief gave them.",
  "**xAI.** I verified the Frontier AI Framework (30 Dec 2025) and the Grok 4.20 system card (Apr 2026). Search results also surfaced a document dated 30 June 2026 labelled as a draft; I did not rely on it.",
  "**Some search results looked unreliable and were not used.** One result reported prompt-injection rates for models I could not confirm exist (\"Sonnet 5\", \"Opus 5\", \"Fable 5\"). The Claude in Chrome GA page was not used for figures.",
  "**Product churn.** ChatGPT agent is marked \"no longer available\" on OpenAI's help centre (successor: ChatGPT Work and cloud browser). Its controls are cited as documented patterns; I did not verify successor-product equivalents.",
  "**Link accessibility.** Some sites (openai.com, iso.org, cyber.gov.au, egazette.gov.in) block automated fetching. I read the openai.com pages through a fetch tool, and the others were found in search results. The links are believed correct but should be click-checked before publication.",
  "**Raw-CoT availability to deployers** varies by vendor and product. I did not verify a current cross-vendor position (§7, §12.1).",
  "**EU AI Act timing** reflects the Digital Omnibus as shown on the AI Act Service Desk: Annex III high-risk rules from 2 Dec 2027, Annex I from 2 Aug 2028.",
  "**NIST COSAiS** agent overlays: the use cases are defined, but no final overlay was confirmed.",
  "**The OpenTelemetry GenAI conventions** are still evolving; attribute names may change.",
  "**Maturity ratings and the comparison matrix** are analytical judgements on public evidence. Absence of public evidence is not proof that a control is absent internally.",
  "**CERT-In** directions (incident reporting and log retention) are relevant to Indian deployers but were not verified in this pass."
 ],
 "sources": [
  {
   "type": "para",
   "text": "**NASSCOM framework source (internal, not public):** *Agentic Governance - Overview*, NASSCOM Agentic AI Governance Guidance working document (Google Doc), accessed 16 Oct 2026."
  },
  {
   "type": "para",
   "text": "**Agent Skills:** [Agent Skills overview and security considerations](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview); [Skills for enterprise](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise); [Skills API guide](https://platform.claude.com/docs/en/build-with-claude/skills-guide); [Equipping agents for the real world with Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)."
  },
  {
   "type": "para",
   "text": "**Lab primary sources.**"
  },
  {
   "type": "list",
   "ordered": false,
   "items": [
    {
     "text": "OpenAI: [Preparedness Framework v2](https://cdn.openai.com/pdf/18a02b5d-6b67-4cec-ab64-68cdfbddebcd/preparedness-framework-v2.pdf); [Model Spec](https://model-spec.openai.com/); [Deliberative alignment](https://openai.com/index/deliberative-alignment/); [Safe-completions](https://arxiv.org/abs/2508.09224); [GPT-5 system card](https://cdn.openai.com/gpt-5-system-card.pdf); [Scheming](https://openai.com/index/detecting-and-reducing-scheming-in-ai-models/); [CoT monitorability](https://openai.com/index/evaluating-chain-of-thought-monitorability/); [ChatGPT agent system card](https://cdn.openai.com/pdf/839e66fc-602c-48bf-81d3-b21eacc3459d/chatgpt_agent_system_card.pdf); [Running Codex safely](https://openai.com/index/running-codex-safely/); [Practices for Governing Agentic AI Systems](https://cdn.openai.com/papers/practices-for-governing-agentic-ai-systems.pdf); [Agents SDK guardrails and approvals](https://developers.openai.com/api/docs/guides/agents/guardrails-approvals)",
     "sub": []
    },
    {
     "text": "Anthropic: [RSP v3.0](https://www.anthropic.com/responsible-scaling-policy/rsp-v3-0); [Claude's constitution](https://www.anthropic.com/news/claude-new-constitution); [Constitutional Classifiers++](https://www.anthropic.com/research/next-generation-constitutional-classifiers); [ASL-3 activation](https://www.anthropic.com/news/activating-asl3-protections); [How we contain Claude](https://www.anthropic.com/engineering/how-we-contain-claude); [Prompt-injection defences in browser use](https://www.anthropic.com/research/prompt-injection-defenses); [Agentic misalignment](https://www.anthropic.com/research/agentic-misalignment); [Sonnet 4.5 system card](https://www.anthropic.com/claude-sonnet-4-5-system-card); [Claude Code sandboxing](https://code.claude.com/docs/en/sandboxing)",
     "sub": []
    },
    {
     "text": "Google DeepMind / Google: [FSF v3](https://deepmind.google/blog/strengthening-our-frontier-safety-framework/); [CaMeL](https://arxiv.org/abs/2503.18813); [Gemini 2.5 Computer Use](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-computer-use-model/); [SAIF agents](https://saif.google/focus-on-agents)",
     "sub": []
    },
    {
     "text": "Meta: [Frontier AI Framework](https://ai.meta.com/static-resource/meta-frontier-ai-framework); [Advanced AI Scaling Framework v2](https://ai.meta.com/static-resource/Meta_Advanced-AI-Scaling-Framework-v2); [Agents Rule of Two](https://ai.meta.com/blog/practical-ai-agent-security/); [Llama protections](https://ai.meta.com/blog/ai-defenders-program-llama-protection-tools/)",
     "sub": []
    },
    {
     "text": "Microsoft: [Frontier Governance Framework](https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/msc/documents/presentations/CSR/Frontier-Governance-Framework-Feb-2026.pdf); [Least privilege for AI agents](https://learn.microsoft.com/en-us/security/zero-trust/sfi/least-privilege-for-ai-agents); [Entra Agent ID](https://learn.microsoft.com/en-us/entra/agent-id/whats-new-agent-id); [Agent 365](https://learn.microsoft.com/en-us/microsoft-agent-365/overview); [Prompt Shields](https://learn.microsoft.com/en-us/azure/ai-services/content-safety/concepts/jailbreak-detection); [Purview DSPM for AI](https://learn.microsoft.com/en-us/purview/dspm-for-ai?tabs=m365)",
     "sub": []
    },
    {
     "text": "Amazon: [Four security principles for agentic AI](https://aws.amazon.com/blogs/security/four-security-principles-for-agentic-ai-systems/); [Agentic AI Lens](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentic-ai-lens.html); [AgentCore Policy](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html); [Bedrock Guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-components.html); [Nova Premier under FMSF](https://arxiv.org/abs/2507.06260)",
     "sub": []
    },
    {
     "text": "xAI: [Frontier AI Framework (Dec 2025)](https://data.x.ai/2025-12-31-xai-frontier-artificial-intelligence-framework.pdf); [Risk Management Framework (Aug 2025)](https://data.x.ai/2025-08-20-xai-risk-management-framework.pdf); [Grok 4.20 system card](https://data.x.ai/2026-04-07-grok-4-20-model-card.pdf)",
     "sub": []
    }
   ]
  },
  {
   "type": "para",
   "text": "**Protocols and standards.** [MCP authorization (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization); [MCP security best practices](https://modelcontextprotocol.io/docs/2025-06-18/tutorials/security/security_best_practices); [A2A specification](https://a2a-protocol.org/latest/specification/); [OTel GenAI agent spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md); [OpenSSF Model Signing](https://openssf.org/blog/2025/06/25/an-introduction-to-the-openssf-model-signing-oms-specification/); [CycloneDX ML-BOM](https://www.cyclonedx.org/guides/OWASP_CycloneDX-Authoritative-Guide-to-AI-ML-BOM-en.pdf); [ISO/IEC 42006](https://www.iso.org/standard/42006); [NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework); [NIST AI 600-1](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf); [NIST COSAiS](https://csrc.nist.gov/projects/cosais/); [NIST NCCoE agent identity](https://www.nccoe.nist.gov/sites/default/files/2026-02/accelerating-the-adoption-of-software-and-ai-agent-identity-and-authorization-concept-paper.pdf)"
  },
  {
   "type": "para",
   "text": "**Security community.** [OWASP Agentic Top 10 2026](https://genai.owasp.org/download/52117/); [OWASP Agentic Threats and Mitigations](https://genai.owasp.org/download/45674/); [OWASP LLM Top 10](https://genai.owasp.org/llm-top-10/); [CSA MAESTRO](https://cloudsecurityalliance.org/blog/2025/02/06/agentic-ai-threat-modeling-framework-maestro); [CSA AICM](https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/)"
  },
  {
   "type": "para",
   "text": "**Government and evaluators.** [NIST/CAISI agent hijacking](https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations); [UK AISI Control Red Team](https://www.aisi.gov.uk/blog/how-our-new-control-red-team-is-stress-testing-frontier-monitors); [AISI incident report](https://www.aisi.gov.uk/blog/incident-report-unsanctioned-agent-behaviour-during-cyber-testing); [Inspect](https://inspect.aisi.org.uk/); [METR time horizons](https://metr.org/time-horizons/); [Five Eyes: Careful Adoption of Agentic AI Services](https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services); [CISA announcement](https://www.cisa.gov/news-events/news/cisa-us-and-international-partners-release-guide-secure-adoption-agentic-ai); [IMDA MGF for Agentic AI](https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf); [EU AI Act timeline](https://ai-act-service-desk.ec.europa.eu/en/ai-act/timeline/timeline-implementation-eu-ai-act); [EU AI Act Art. 14](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14)"
  },
  {
   "type": "para",
   "text": "**India.** [India AI Governance Guidelines (Nov 2025)](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025115685601.pdf); [DPDP Rules 2025](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa); [NASSCOM: Responsible AI is becoming infrastructure](https://www.nasscom.in/ai/blog/responsible-ai-is-becoming-infrastructure-in-the-age-of-agents.html); [NASSCOM: Securing the Agent Loop](https://www.nasscom.in/ai/blog/securing-the-agent-loop.html); [NASSCOM community: When AI can act](https://community.nasscom.in/communities/ai/when-ai-can-act-governance-must-act-too)"
  }
 ],
 "fw": [
  {
   "refId": "ASI01",
   "label": "OWASP ASI01 Agent Goal Hijack",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "ASI02",
   "label": "OWASP ASI02 Tool Misuse & Exploitation",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "ASI03",
   "label": "OWASP ASI03 Identity & Privilege Abuse",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "ASI04",
   "label": "OWASP ASI04 Agentic Supply Chain Vulnerabilities",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "ASI05",
   "label": "OWASP ASI05 Unexpected Code Execution",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "ASI06",
   "label": "OWASP ASI06 Memory & Context Poisoning",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "ASI07",
   "label": "OWASP ASI07 Insecure Inter-Agent Communication",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "ASI08",
   "label": "OWASP ASI08 Cascading Failures",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "ASI09",
   "label": "OWASP ASI09 Human-Agent Trust Exploitation",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "ASI10",
   "label": "OWASP ASI10 Rogue Agents",
   "url": "https://genai.owasp.org/download/52117/",
   "kind": "owasp"
  },
  {
   "refId": "LLM01",
   "label": "OWASP LLM01:2025 Prompt Injection",
   "url": "https://genai.owasp.org/llm-top-10/",
   "kind": "owasp"
  },
  {
   "refId": "LLM02",
   "label": "OWASP LLM02:2025 Sensitive Information Disclosure",
   "url": "https://genai.owasp.org/llm-top-10/",
   "kind": "owasp"
  },
  {
   "refId": "LLM03",
   "label": "OWASP LLM03:2025 Supply Chain",
   "url": "https://genai.owasp.org/llm-top-10/",
   "kind": "owasp"
  },
  {
   "refId": "LLM04",
   "label": "OWASP LLM04:2025 Data and Model Poisoning",
   "url": "https://genai.owasp.org/llm-top-10/",
   "kind": "owasp"
  },
  {
   "refId": "LLM05",
   "label": "OWASP LLM05:2025 Improper Output Handling",
   "url": "https://genai.owasp.org/llm-top-10/",
   "kind": "owasp"
  },
  {
   "refId": "LLM06",
   "label": "OWASP LLM06:2025 Excessive Agency",
   "url": "https://genai.owasp.org/llm-top-10/",
   "kind": "owasp"
  },
  {
   "refId": "LLM09",
   "label": "OWASP LLM09:2025 Misinformation",
   "url": "https://genai.owasp.org/llm-top-10/",
   "kind": "owasp"
  },
  {
   "refId": "LLM10",
   "label": "OWASP LLM10:2025 Unbounded Consumption",
   "url": "https://genai.owasp.org/llm-top-10/",
   "kind": "owasp"
  },
  {
   "refId": "OWASP-TM",
   "label": "OWASP Agentic AI Threats & Mitigations",
   "url": "https://genai.owasp.org/download/45674/",
   "kind": "owasp"
  },
  {
   "refId": "AML.T0051",
   "label": "MITRE ATLAS AML.T0051 LLM Prompt Injection",
   "url": "https://atlas.mitre.org/techniques/AML.T0051",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0054",
   "label": "MITRE ATLAS AML.T0054 LLM Jailbreak",
   "url": "https://atlas.mitre.org/techniques/AML.T0054",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0053",
   "label": "MITRE ATLAS AML.T0053 AI Agent Tool Invocation",
   "url": "https://atlas.mitre.org/techniques/AML.T0053",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0010",
   "label": "MITRE ATLAS AML.T0010 AI Supply Chain Compromise",
   "url": "https://atlas.mitre.org/techniques/AML.T0010",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0080",
   "label": "MITRE ATLAS AML.T0080 AI Agent Context Poisoning",
   "url": "https://atlas.mitre.org/techniques/AML.T0080",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0086",
   "label": "MITRE ATLAS AML.T0086 Exfiltration via AI Agent Tool Invocation",
   "url": "https://atlas.mitre.org/techniques/AML.T0086",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0105",
   "label": "MITRE ATLAS AML.T0105 Escape to Host",
   "url": "https://atlas.mitre.org/techniques/AML.T0105",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0098",
   "label": "MITRE ATLAS AML.T0098 AI Agent Tool Credential Harvesting",
   "url": "https://atlas.mitre.org/techniques/AML.T0098",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0083",
   "label": "MITRE ATLAS AML.T0083 Credentials from AI Agent Configuration",
   "url": "https://atlas.mitre.org/techniques/AML.T0083",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0104",
   "label": "MITRE ATLAS AML.T0104 Publish Poisoned AI Agent Tool",
   "url": "https://atlas.mitre.org/techniques/AML.T0104",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0034.002",
   "label": "MITRE ATLAS AML.T0034.002 Agentic Resource Consumption",
   "url": "https://atlas.mitre.org/techniques/AML.T0034.002",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0081",
   "label": "MITRE ATLAS AML.T0081 Modify AI Agent Configuration",
   "url": "https://atlas.mitre.org/techniques/AML.T0081",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0097",
   "label": "MITRE ATLAS AML.T0097 Virtualization/Sandbox Evasion",
   "url": "https://atlas.mitre.org/techniques/AML.T0097",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0102",
   "label": "MITRE ATLAS AML.T0102 Generate Malicious Commands",
   "url": "https://atlas.mitre.org/techniques/AML.T0102",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0012",
   "label": "MITRE ATLAS AML.T0012 Valid Accounts",
   "url": "https://atlas.mitre.org/techniques/AML.T0012",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0101",
   "label": "MITRE ATLAS AML.T0101 Data Destruction via AI Agent Tool Invocation",
   "url": "https://atlas.mitre.org/techniques/AML.T0101",
   "kind": "mitre"
  },
  {
   "refId": "AML.T0103",
   "label": "MITRE ATLAS AML.T0103 Deploy AI Agent",
   "url": "https://atlas.mitre.org/techniques/AML.T0103",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0026",
   "label": "MITRE ATLAS AML.M0026 Privileged AI Agent Permissions Configuration",
   "url": "https://atlas.mitre.org/mitigations/AML.M0026",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0027",
   "label": "MITRE ATLAS AML.M0027 Single-User AI Agent Permissions Configuration",
   "url": "https://atlas.mitre.org/mitigations/AML.M0027",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0028",
   "label": "MITRE ATLAS AML.M0028 AI Agent Tools Permissions Configuration",
   "url": "https://atlas.mitre.org/mitigations/AML.M0028",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0029",
   "label": "MITRE ATLAS AML.M0029 Human In-the-Loop for AI Agent Actions",
   "url": "https://atlas.mitre.org/mitigations/AML.M0029",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0030",
   "label": "MITRE ATLAS AML.M0030 Restrict AI Agent Tool Invocation on Untrusted Data",
   "url": "https://atlas.mitre.org/mitigations/AML.M0030",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0031",
   "label": "MITRE ATLAS AML.M0031 Memory Hardening",
   "url": "https://atlas.mitre.org/mitigations/AML.M0031",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0032",
   "label": "MITRE ATLAS AML.M0032 Segmentation of AI Agent Components",
   "url": "https://atlas.mitre.org/mitigations/AML.M0032",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0033",
   "label": "MITRE ATLAS AML.M0033 Input and Output Validation for AI Agent Components",
   "url": "https://atlas.mitre.org/mitigations/AML.M0033",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0024",
   "label": "MITRE ATLAS AML.M0024 AI Telemetry Logging",
   "url": "https://atlas.mitre.org/mitigations/AML.M0024",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0020",
   "label": "MITRE ATLAS AML.M0020 Generative AI Guardrails",
   "url": "https://atlas.mitre.org/mitigations/AML.M0020",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0023",
   "label": "MITRE ATLAS AML.M0023 AI Bill of Materials",
   "url": "https://atlas.mitre.org/mitigations/AML.M0023",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0013",
   "label": "MITRE ATLAS AML.M0013 Code Signing",
   "url": "https://atlas.mitre.org/mitigations/AML.M0013",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0014",
   "label": "MITRE ATLAS AML.M0014 Verify AI Artifacts",
   "url": "https://atlas.mitre.org/mitigations/AML.M0014",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0022",
   "label": "MITRE ATLAS AML.M0022 Generative AI Model Alignment",
   "url": "https://atlas.mitre.org/mitigations/AML.M0022",
   "kind": "mitre"
  },
  {
   "refId": "AML.M0005",
   "label": "MITRE ATLAS AML.M0005 Control Access to AI Models and Data at Rest",
   "url": "https://atlas.mitre.org/mitigations/AML.M0005",
   "kind": "mitre"
  },
  {
   "refId": "NIST-RMF",
   "label": "NIST AI RMF",
   "url": "https://www.nist.gov/itl/ai-risk-management-framework",
   "kind": "nist"
  },
  {
   "refId": "NIST-600",
   "label": "NIST AI 600-1 (GenAI Profile)",
   "url": "https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf",
   "kind": "nist"
  },
  {
   "refId": "NCCOE",
   "label": "NIST NCCoE agent identity & authorisation concept paper",
   "url": "https://www.nccoe.nist.gov/sites/default/files/2026-02/accelerating-the-adoption-of-software-and-ai-agent-identity-and-authorization-concept-paper.pdf",
   "kind": "nist"
  },
  {
   "refId": "COSAIS",
   "label": "NIST COSAiS (SP 800-53 AI overlays)",
   "url": "https://csrc.nist.gov/projects/cosais/",
   "kind": "nist"
  },
  {
   "refId": "CAISI",
   "label": "NIST/CAISI agent hijacking evaluations",
   "url": "https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations",
   "kind": "nist"
  },
  {
   "refId": "AICM",
   "label": "CSA AI Controls Matrix (AICM)",
   "url": "https://cloudsecurityalliance.org/artifacts/ai-controls-matrix/",
   "kind": "csa"
  },
  {
   "refId": "MAESTRO",
   "label": "CSA MAESTRO agentic threat modelling",
   "url": "https://cloudsecurityalliance.org/blog/2025/02/06/agentic-ai-threat-modeling-framework-maestro",
   "kind": "csa"
  },
  {
   "refId": "ISO",
   "label": "ISO/IEC AI standards (42001, 42005, 42006)",
   "url": "https://www.iso.org/sectors/it-technologies/ai",
   "kind": "standard"
  },
  {
   "refId": "EU12",
   "label": "EU AI Act (Art. 12 record-keeping, consolidated text)",
   "url": "https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng",
   "kind": "regulation"
  },
  {
   "refId": "EU14",
   "label": "EU AI Act Art. 14 human oversight",
   "url": "https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-14",
   "kind": "regulation"
  },
  {
   "refId": "IMDA",
   "label": "IMDA Model Governance Framework for Agentic AI",
   "url": "https://www.imda.gov.sg/-/media/imda/files/about/emerging-tech-and-research/artificial-intelligence/mgf-for-agentic-ai.pdf",
   "kind": "government"
  },
  {
   "refId": "FIVEEYES",
   "label": "Five Eyes: Careful Adoption of Agentic AI Services",
   "url": "https://www.cyber.gov.au/business-government/secure-design/artificial-intelligence/careful-adoption-of-agentic-ai-services",
   "kind": "government"
  },
  {
   "refId": "DPDP",
   "label": "DPDP Rules 2025 (MeitY)",
   "url": "https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa",
   "kind": "regulation"
  },
  {
   "refId": "INDIA-GL",
   "label": "India AI Governance Guidelines (Nov 2025)",
   "url": "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025115685601.pdf",
   "kind": "government"
  },
  {
   "refId": "OAI-PF",
   "label": "OpenAI Preparedness Framework v2",
   "url": "https://cdn.openai.com/pdf/18a02b5d-6b67-4cec-ab64-68cdfbddebcd/preparedness-framework-v2.pdf",
   "kind": "lab"
  },
  {
   "refId": "ANT-RSP",
   "label": "Anthropic RSP v3.0",
   "url": "https://www.anthropic.com/responsible-scaling-policy/rsp-v3-0",
   "kind": "lab"
  },
  {
   "refId": "GDM-FSF",
   "label": "Google DeepMind Frontier Safety Framework v3",
   "url": "https://storage.googleapis.com/deepmind-media/DeepMind.com/Blog/strengthening-our-frontier-safety-framework/frontier-safety-framework_3.pdf",
   "kind": "lab"
  },
  {
   "refId": "META-FAF",
   "label": "Meta Frontier AI Framework",
   "url": "https://ai.meta.com/static-resource/meta-frontier-ai-framework",
   "kind": "lab"
  },
  {
   "refId": "XAI-FAF",
   "label": "xAI Frontier AI Framework (Dec 2025)",
   "url": "https://data.x.ai/2025-12-31-xai-frontier-artificial-intelligence-framework.pdf",
   "kind": "lab"
  },
  {
   "refId": "META-R2",
   "label": "Meta Agents Rule of Two",
   "url": "https://ai.meta.com/blog/practical-ai-agent-security/",
   "kind": "lab"
  },
  {
   "refId": "OAI-PRAC",
   "label": "OpenAI Practices for Governing Agentic AI Systems",
   "url": "https://cdn.openai.com/papers/practices-for-governing-agentic-ai-systems.pdf",
   "kind": "lab"
  },
  {
   "refId": "MCP-AUTH",
   "label": "MCP authorization spec (2026-07-28)",
   "url": "https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization",
   "kind": "standard"
  },
  {
   "refId": "A2A",
   "label": "A2A protocol specification",
   "url": "https://a2a-protocol.org/latest/specification/",
   "kind": "standard"
  },
  {
   "refId": "OTEL",
   "label": "OpenTelemetry GenAI agent spans",
   "url": "https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md",
   "kind": "standard"
  }
 ]
};

// ===========================================================================
// Lookups and helpers
// ===========================================================================

export const OWNERS: Owner[] = ["Lab", "Platform", "Deployer", "Auditor", "Government"];
export const NATURES: Nature[] = ["Deterministic", "Organisational", "Probabilistic", "Empirical"];
export const STAGES: LifecycleStage[] = ["Training", "Pre-deployment", "Deployment", "Runtime", "Post-incident", "Retirement"];
export const TIERS: { tier: number; name: string; focus: string }[] = [
  { tier: 1, name: "Tier 1: Minimal", focus: "Standard organisational IT and data policies" },
  { tier: 2, name: "Tier 2: Standard", focus: "Baseline TRUSTABLE principles; annual reviews" },
  { tier: 3, name: "Tier 3: Enhanced", focus: "Human-in-the-loop; quarterly audits; robust monitoring" },
  { tier: 4, name: "Tier 4: Critical", focus: "Continuous oversight; independent third-party audits; strict kill-switches" },
];
export const AGENT_TYPES: { id: AgentType; label: string; carrier: string }[] = [
  { id: "coding", label: "Coding agents", carrier: "Rely on the vendor's sandbox and managed settings; the deployer configures what is exposed." },
  { id: "engineered", label: "Engineered agents", carrier: "The enterprise builds most controls itself through SDKs and gateways." },
  { id: "platform", label: "Platform (UI) agents", carrier: "The deployer is limited to the controls the platform exposes." },
  { id: "open", label: "Open / ambient autonomous agents", carrier: "No provider-side runtime controls; the deployer or user carries all of them." },
];

const LOOP: Record<LifecycleStage, string> = {
  Training: "Prevent",
  "Pre-deployment": "Prevent",
  Deployment: "Prevent",
  Runtime: "Prevent / Detect",
  "Post-incident": "Respond / Recover / Learn",
  Retirement: "Lifecycle end",
};

const KIND_LABEL: Record<SourceKind, string> = {
  owasp: "OWASP", mitre: "MITRE ATLAS", nist: "NIST", csa: "CSA", standard: "Standard", regulation: "Regulation",
  government: "Government", industry: "Industry", lab: "Lab", platform: "Platform", research: "Research",
};

function contains<T>(arr: T[], v: T): boolean {
  return arr.indexOf(v) !== -1;
}

export const ALL_CONTROLS: Control[] = CONTROL_FAMILIES.reduce<Control[]>((a, f) => a.concat(f.controls), []);

const CONTROL_FAMILY: Record<string, string> = {};
CONTROL_FAMILIES.forEach((f) => f.controls.forEach((c) => { CONTROL_FAMILY[c.id] = f.code; }));

/** Document control ID (e.g. "C5") → page control (family control or upstream appendix entry) */
export const REPORT_INDEX: Record<string, { id: string; family: string | null; title: string; upstream: boolean }> = {};
ALL_CONTROLS.forEach((c) => {
  if (c.reportRef) REPORT_INDEX[c.reportRef] = { id: c.id, family: CONTROL_FAMILY[c.id], title: c.title, upstream: false };
});
UPSTREAM_LAB_CONTROLS.forEach((c) => {
  if (c.reportRef) REPORT_INDEX[c.reportRef] = { id: c.id, family: c.supportsFamily, title: c.title, upstream: true };
});

const categoryById = (id: number): FailureCategory | undefined => FAILURE_TAXONOMY.filter((c) => c.id === id)[0];
const familyByCode = (code: string): ControlFamily | undefined => CONTROL_FAMILIES.filter((f) => f.code === code)[0];
const domId = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Expand document ID ranges like "C2–C9", "H1–H3", "F-1 to F-7" and single IDs into a list of report IDs */
export function extractReportIds(text: string): string[] {
  const out: string[] = [];
  const add = (id: string): void => { if (REPORT_INDEX[id] && !contains(out, id)) out.push(id); };
  const range = /\b(F-|[A-EGH])(\d{1,2})\s*(?:–|-|to)\s*(?:F-|[A-EGH])?(\d{1,2})\b/g;
  let m: RegExpExecArray | null;
  while ((m = range.exec(text)) !== null) {
    for (let i = Number(m[2]); i <= Number(m[3]); i++) add(m[1] + i);
  }
  const single = /\b(F-\d|[A-EGH]\d{1,2})\b/g;
  while ((m = single.exec(text)) !== null) add(m[1]);
  return out;
}

export function familiesFor(text: string): string[] {
  const fams: string[] = [];
  extractReportIds(text).forEach((id) => {
    const r = REPORT_INDEX[id];
    const code = r.upstream ? "LAB" : (r.family as string);
    if (!contains(fams, code)) fams.push(code);
  });
  return fams.sort((a, b) => famOrder(a) - famOrder(b));
}
function famOrder(code: string): number {
  return code === "LAB" ? 99 : Number(code.replace("CF-", ""));
}

// ===========================================================================
// Filters and URL hash state
// ===========================================================================

export type TabId =
  | "overview" | "families" | "taxonomy" | "matrix" | "carry" | "gaps" | "nasscom" | "implications" | "lab" | "sources";

export const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "families", label: "Control Families" },
  { id: "taxonomy", label: "Failure Taxonomy (18)" },
  { id: "matrix", label: "Coverage Matrix" },
  { id: "carry", label: "Who Carries What" },
  { id: "gaps", label: "Gaps" },
  { id: "nasscom", label: "NASSCOM Mapping" },
  { id: "implications", label: "Implications" },
  { id: "lab", label: "Lab Controls" },
  { id: "sources", label: "Sources & Caveats" },
];

export interface Filters {
  cats: number[];
  owner: Owner | "";
  nature: Nature | "";
  tier: number;
  stage: LifecycleStage | "";
  agent: AgentType | "";
  q: string;
}

const EMPTY: Filters = { cats: [], owner: "", nature: "", tier: 0, stage: "", agent: "", q: "" };

export function isActive(f: Filters): boolean {
  return f.cats.length > 0 || f.owner !== "" || f.nature !== "" || f.tier > 0 || f.stage !== "" || f.agent !== "" || f.q.trim() !== "";
}

function haystack(c: Control): string {
  return [c.id, c.reportRef || "", c.title, c.description, c.rationale, c.whoNote, c.maturity]
    .concat(c.sources.map((s) => s.label + " " + (s.refId || "")))
    .join(" ")
    .toLowerCase();
}

export function matchControl(c: Control, f: Filters, applyTier: boolean): boolean {
  if (f.cats.length > 0 && !c.riskRefs.some((r) => contains(f.cats, r))) return false;
  if (f.owner !== "" && !contains(c.owners, f.owner)) return false;
  if (f.nature !== "" && c.nature !== f.nature) return false;
  if (applyTier && f.tier > 0 && (c.minTier === null || c.minTier > f.tier)) return false;
  if (f.stage !== "" && !contains(c.lifecycle, f.stage)) return false;
  if (f.agent !== "" && !contains(c.agentTypes, f.agent)) return false;
  const q = f.q.trim().toLowerCase();
  if (q !== "") {
    const h = haystack(c);
    if (!q.split(/\s+/).every((w) => h.indexOf(w) !== -1)) return false;
  }
  return true;
}

function readHash(): { tab: TabId; filters: Filters } {
  const res = { tab: "overview" as TabId, filters: { ...EMPTY, cats: [] as number[] } };
  if (typeof window === "undefined") return res;
  const h = window.location.hash.replace(/^#/, "");
  if (h.indexOf("=") === -1) return res;
  h.split("&").forEach((kv) => {
    const i = kv.indexOf("=");
    const k = kv.slice(0, i);
    const v = decodeURIComponent(kv.slice(i + 1));
    if (k === "tab" && TABS.some((t) => t.id === v)) res.tab = v as TabId;
    if (k === "cats" && v) res.filters.cats = v.split(",").map(Number).filter((n) => n >= 1 && n <= 18);
    if (k === "owner" && contains<string>(OWNERS, v)) res.filters.owner = v as Owner;
    if (k === "nature" && contains<string>(NATURES, v)) res.filters.nature = v as Nature;
    if (k === "tier") res.filters.tier = Math.max(0, Math.min(4, Number(v) || 0));
    if (k === "stage" && contains<string>(STAGES, v)) res.filters.stage = v as LifecycleStage;
    if (k === "agent" && AGENT_TYPES.some((a) => a.id === v)) res.filters.agent = v as AgentType;
    if (k === "q") res.filters.q = v;
  });
  return res;
}

function writeHash(tab: TabId, f: Filters): void {
  if (typeof window === "undefined" || !window.history || !window.history.replaceState) return;
  const parts = ["tab=" + tab];
  if (f.cats.length) parts.push("cats=" + f.cats.join(","));
  if (f.owner) parts.push("owner=" + encodeURIComponent(f.owner));
  if (f.nature) parts.push("nature=" + encodeURIComponent(f.nature));
  if (f.tier) parts.push("tier=" + f.tier);
  if (f.stage) parts.push("stage=" + encodeURIComponent(f.stage));
  if (f.agent) parts.push("agent=" + f.agent);
  if (f.q.trim()) parts.push("q=" + encodeURIComponent(f.q.trim()));
  window.history.replaceState(null, "", "#" + parts.join("&"));
}

/** Count of controls in each family addressing each failure category (optionally filtered) */
export function coverageMatrix(
  f: Filters = EMPTY,
): Record<string, Record<number, number>> {
  const ff: Filters = { ...f, cats: [] };
  const m: Record<string, Record<number, number>> = {};
  CONTROL_FAMILIES.forEach((fam) => {
    const row: Record<number, number> = {};
    FAILURE_TAXONOMY.forEach((c) => { row[c.id] = 0; });
    fam.controls.forEach((ctl) => {
      if (!matchControl(ctl, ff, true)) return;
      ctl.riskRefs.forEach((r) => { row[r] = (row[r] || 0) + 1; });
    });
    m[fam.code] = row;
  });
  const lab: Record<number, number> = {};
  FAILURE_TAXONOMY.forEach((c) => { lab[c.id] = 0; });
  UPSTREAM_LAB_CONTROLS.forEach((ctl) => {
    if (!matchControl(ctl, ff, false)) return;
    ctl.riskRefs.forEach((r) => { lab[r] = (lab[r] || 0) + 1; });
  });
  m.LAB = lab;
  return m;
}

// ===========================================================================
// Styles
// ===========================================================================

const CSS = `
.acp2{--ink:#1b2433;--muted:#5b6678;--line:#dde2ea;--bg:#f5f7fb;--navy:#1f3864;--accent:#2f6fde;--warn:#a35400;--ok:#1f7a4d;
 font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--ink);line-height:1.5;background:var(--bg);min-height:100vh}
.acp2 *{box-sizing:border-box}
.acp2 a{color:var(--accent);text-decoration:none;cursor:pointer}.acp2 a:hover{text-decoration:underline}
.acp2 .top{background:var(--navy);color:#fff;padding:18px 24px 0}
.acp2 .top h1{margin:0;font-size:24px}.acp2 .top .sub{opacity:.85;font-size:14px;margin:2px 0 12px}
.acp2 .tabs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:thin}
.acp2 .tab{background:transparent;border:0;color:#cfd8ea;padding:9px 13px;font:inherit;font-size:13.5px;cursor:pointer;border-radius:8px 8px 0 0;white-space:nowrap}
.acp2 .tab:hover{color:#fff;background:rgba(255,255,255,.08)}
.acp2 .tab.on{background:var(--bg);color:var(--navy);font-weight:700}
.acp2 .wrap{display:grid;grid-template-columns:230px minmax(0,1fr);gap:22px;max-width:1360px;margin:0 auto;padding:18px 22px 60px}
.acp2 .side{position:sticky;top:12px;align-self:start;max-height:calc(100vh - 24px);overflow:auto;font-size:13px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.acp2 .side h4{margin:4px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.acp2 .side a{display:block;padding:3px 0;color:var(--ink)}.acp2 .side a:hover{color:var(--accent)}
.acp2 .side .sm{font-size:12px;padding-left:10px;color:var(--muted)}
.acp2 main{min-width:0}
.acp2 h2{font-size:20px;color:var(--navy);margin:26px 0 10px;scroll-margin-top:12px}
.acp2 h2:first-child{margin-top:0}
.acp2 h3{font-size:16px;color:var(--navy);margin:16px 0 8px;scroll-margin-top:12px}
.acp2 .card{background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:10px 0}
.acp2 .muted{color:var(--muted)}.acp2 .small{font-size:12.5px}
.acp2 .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.acp2 .kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:10px 0}
.acp2 .kpi{background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.acp2 .kpi b{display:block;font-size:22px;color:var(--navy)}
.acp2 table{border-collapse:collapse;width:100%;font-size:13px;background:#fff}
.acp2 th{background:var(--navy);color:#fff;text-align:left;padding:6px 8px;font-weight:600;vertical-align:bottom}
.acp2 td{border-bottom:1px solid var(--line);padding:6px 8px;vertical-align:top}
.acp2 .tw{overflow-x:auto;border:1px solid var(--line);border-radius:8px;margin:8px 0}
.acp2 .chip{display:inline-block;font-size:11.5px;border-radius:999px;padding:1px 8px;margin:2px 4px 2px 0;border:1px solid #c7d3ea;background:#f2f6fd;color:#1d4fa8;white-space:nowrap;cursor:pointer;font-family:inherit;line-height:1.6}
.acp2 .chip.new{border-color:#f1d6a8;background:#fff8ec;color:var(--warn)}
.acp2 .chip.fam{border-color:#bfe0cf;background:#eefaf3;color:var(--ok)}
.acp2 .chip.fw{border-color:var(--line);background:#f7f7f7;color:#333}
.acp2 .chip.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.acp2 .ref{font-weight:600;border-bottom:1px dotted var(--accent)}
.acp2 .badge{display:inline-block;font-size:11px;font-weight:600;padding:1px 7px;border-radius:999px;margin-left:6px;vertical-align:middle;background:#eef2f7;color:var(--navy)}
.acp2 .b-new{background:#e6f0ff;color:#1d4fa8}.acp2 .b-draft{background:#fff1dd;color:var(--warn)}.acp2 .b-syn{background:#efe8ff;color:#5b3aa8}.acp2 .b-min{background:#e7f6ee;color:var(--ok)}
.acp2 .fbar{position:sticky;top:0;z-index:6;background:rgba(255,255,255,.97);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 0 12px;box-shadow:0 2px 8px rgba(20,30,60,.06)}
.acp2 .frow{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}
.acp2 .fbar label{font-size:12px;color:var(--muted);display:flex;gap:5px;align-items:center}
.acp2 select,.acp2 input[type=search]{font:inherit;font-size:13px;padding:4px 7px;border:1px solid var(--line);border-radius:6px;background:#fff}
.acp2 input[type=search]{min-width:200px}
.acp2 .btn{font:inherit;font-size:12.5px;padding:4px 10px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer}
.acp2 .btn:hover{border-color:var(--accent)}.acp2 .btn.pri{background:var(--accent);color:#fff;border-color:var(--accent)}
.acp2 .catpick{display:flex;flex-wrap:wrap;margin-top:6px}
.acp2 .count{font-size:12.5px;color:var(--navy);font-weight:600}
.acp2 .acc{background:#fff;border:1px solid var(--line);border-radius:10px;margin:10px 0;overflow:hidden;scroll-margin-top:90px}
.acp2 .acc.dim{opacity:.55}
.acp2 .acch{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;background:#fff;border:0;padding:12px 14px;cursor:pointer;font:inherit;color:inherit}
.acp2 .acch:hover{background:#fafbfd}
.acp2 .caret{display:inline-block;width:14px;color:var(--muted);transition:transform .15s;flex:none;margin-top:2px}
.acp2 .caret.open{transform:rotate(90deg)}
.acp2 .accb{padding:2px 16px 14px 38px;border-top:1px solid var(--line)}
.acp2 .ctl{border:1px solid var(--line);border-radius:8px;margin:8px 0;scroll-margin-top:90px}
.acp2 .ctl.focus{outline:2px solid var(--accent)}
.acp2 .ctlh{display:flex;gap:8px;align-items:flex-start;width:100%;text-align:left;background:#fbfcfe;border:0;border-radius:8px;padding:8px 10px;cursor:pointer;font:inherit;color:inherit}
.acp2 .ctlb{padding:4px 12px 10px 32px;font-size:13.5px}
.acp2 .kv{display:grid;grid-template-columns:150px minmax(0,1fr);gap:4px 12px;margin:6px 0}
.acp2 .kv>div:nth-child(odd){color:var(--muted);font-size:12.5px;font-weight:600}
.acp2 .ladder{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:4px 0}
.acp2 .rung{border:1px solid var(--line);border-radius:6px;padding:5px 7px;font-size:12px;background:#fafbfd}
.acp2 .rung.req{border-color:#9cc3a9;background:#eefaf3}
.acp2 .rung.sel{outline:2px solid var(--accent)}
.acp2 .rung b{display:block;font-size:11px;color:var(--navy)}
.acp2 .matrix td,.acp2 .matrix th{text-align:center;padding:4px 3px;font-size:12px;min-width:30px}
.acp2 .matrix td.fn,.acp2 .matrix th.fn{text-align:left;white-space:nowrap;min-width:230px}
.acp2 .matrix th button{background:transparent;border:0;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.acp2 .cell{border:0;width:100%;height:26px;border-radius:4px;cursor:pointer;font:inherit;font-weight:600}
.acp2 .cell.sel{outline:2px solid #ff9d00}
.acp2 .empty{color:var(--muted);font-style:italic;font-size:13px;padding:8px 0}
.acp2 .note{background:#fff8ec;border:1px solid #f1d6a8;border-radius:8px;padding:9px 12px;font-size:13px;margin:10px 0}
.acp2 ul.tight{margin:4px 0;padding-left:20px}.acp2 ul.tight li{margin:3px 0}
@media (max-width: 900px){.acp2 .wrap{grid-template-columns:1fr}.acp2 .side{position:static;max-height:none}.acp2 .kv{grid-template-columns:1fr}.acp2 .ladder{grid-template-columns:1fr 1fr}}
`;

// ===========================================================================
// Inline Markdown with in-page links
// ===========================================================================

export interface Nav {
  toControl: (reportOrControlId: string) => void;
  toCategory: (n: number) => void;
  toFamily: (code: string) => void;
  toTab: (tab: TabId, anchor?: string) => void;
}

const SECTION_TAB = (n: number): TabId =>
  n <= 2 ? "overview" : n <= 11 ? "carry" : n === 12 ? "gaps" : n === 13 ? "nasscom" : n === 14 ? "implications" : "sources";

const TOKEN =
  /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|`([^`]+)`|\b(F-\d|[A-EGH](?:1[0-4]|[1-9]))\b|\bF(1[0-8]|[1-9])\b|§(\d{1,2})(?:\.(\d))?/g;

export function Md({ text, nav }: { text: string; nav: Nav }): React.ReactElement {
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  const re = new RegExp(TOKEN.source, "g");
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = k++;
    if (m[1] !== undefined) {
      out.push(<a key={key} href={m[2]} target="_blank" rel="noreferrer">{m[1]}</a>);
    } else if (m[3] !== undefined) {
      out.push(<strong key={key}><Md text={m[3]} nav={nav} /></strong>);
    } else if (m[4] !== undefined) {
      out.push(<em key={key}><Md text={m[4]} nav={nav} /></em>);
    } else if (m[5] !== undefined) {
      out.push(<code key={key} style={{ fontSize: "0.92em", background: "#f1f3f7", padding: "0 3px", borderRadius: 3 }}>{m[5]}</code>);
    } else if (m[6] !== undefined) {
      const id = m[6];
      const r = REPORT_INDEX[id];
      if (r) {
        out.push(
          <a key={key} className="ref" title={`${id} → ${r.id}: ${r.title}`} onClick={(e) => { e.preventDefault(); nav.toControl(id); }} href={`#c-${domId(r.id)}`}>
            {id}
          </a>,
        );
      } else out.push(id);
    } else if (m[7] !== undefined) {
      const n = Number(m[7]);
      const c = categoryById(n);
      out.push(
        <a key={key} className="ref" title={c ? `${n}. ${c.name}` : ""} onClick={(e) => { e.preventDefault(); nav.toCategory(n); }} href={`#fc-${n}`}>
          F{n}
        </a>,
      );
    } else if (m[8] !== undefined) {
      const n = Number(m[8]);
      out.push(
        <a key={key} title="Go to the section in this page" onClick={(e) => { e.preventDefault(); nav.toTab(SECTION_TAB(n)); }} href="#">
          §{m[8]}{m[9] !== undefined ? "." + m[9] : ""}
        </a>,
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

function Blocks({ blocks, nav, famColumn }: { blocks: DocBlock[]; nav: Nav; famColumn?: boolean }): React.ReactElement {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === "para") return <p key={i}><Md text={b.text} nav={nav} /></p>;
        if (b.type === "list") {
          const items = b.items.map((it, j) => (
            <li key={j}>
              <Md text={it.text} nav={nav} />
              {it.sub.length > 0 && (
                <ul className="tight">{it.sub.map((s, x) => <li key={x}><Md text={s} nav={nav} /></li>)}</ul>
              )}
            </li>
          ));
          return b.ordered ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>;
        }
        return <DocTable key={i} header={b.header} rows={b.rows} nav={nav} famColumn={famColumn} />;
      })}
    </>
  );
}

function DocTable({ header, rows, nav, famColumn }: { header: string[]; rows: string[][]; nav: Nav; famColumn?: boolean }): React.ReactElement {
  return (
    <div className="tw">
      <table>
        <thead>
          <tr>
            {header.map((h, i) => <th key={i}>{h.replace(/\*\*/g, "")}</th>)}
            {famColumn && <th>Control families (realigned)</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => <td key={j}><Md text={c} nav={nav} /></td>)}
              {famColumn && (
                <td><FamChips codes={familiesFor(r.join(" "))} nav={nav} /></td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FamChips({ codes, nav }: { codes: string[]; nav: Nav }): React.ReactElement {
  if (codes.length === 0) return <span className="muted small">—</span>;
  return (
    <span>
      {codes.map((c) => {
        const f = familyByCode(c);
        return (
          <button key={c} type="button" className="chip fam" title={f ? f.name : "Upstream lab controls"} onClick={() => (c === "LAB" ? nav.toTab("lab") : nav.toFamily(c))}>
            {c === "LAB" ? "Lab (upstream)" : c}
          </button>
        );
      })}
    </span>
  );
}

function CatChips({ ids, onPick, selected }: { ids: number[]; onPick: (n: number) => void; selected?: number[] }): React.ReactElement {
  return (
    <span>
      {ids.map((n) => {
        const c = categoryById(n);
        const on = selected ? contains(selected, n) : false;
        return (
          <button key={n} type="button" className={`chip${c && c.isNew ? " new" : ""}${on ? " on" : ""}`} title={c ? c.question : ""} onClick={() => onPick(n)}>
            {n}. {c ? c.name : "?"}
          </button>
        );
      })}
    </span>
  );
}

function SourceList({ sources }: { sources: SourceRef[] }): React.ReactElement {
  const fw = sources.filter((s) => s.refId !== undefined);
  const ev = sources.filter((s) => s.refId === undefined);
  return (
    <div>
      {fw.length > 0 && (
        <div>
          {fw.map((s) => (
            <a key={s.url + s.label} className="chip fw" href={s.url} target="_blank" rel="noreferrer" title={KIND_LABEL[s.kind]}>
              {/^(ASI|LLM|AML)/.test(s.refId || "") ? s.label : `${KIND_LABEL[s.kind]}: ${s.label}`}
            </a>
          ))}
        </div>
      )}
      {ev.length > 0 && (
        <div className="small" style={{ marginTop: 4 }}>
          {ev.map((s, i) => (
            <span key={s.url + s.label}>
              {i > 0 ? " · " : ""}
              <a href={s.url} target="_blank" rel="noreferrer" title={KIND_LABEL[s.kind]}>{s.label}</a>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// Control and family accordions
// ===========================================================================

function ControlCard({
  ctl, family, open, onToggle, nav, onCat, focus, selTier, cats,
}: {
  ctl: Control; family: ControlFamily | undefined; open: boolean; onToggle: () => void; nav: Nav;
  onCat: (n: number) => void; focus: boolean; selTier: number; cats: number[];
}): React.ReactElement {
  const up = ctl as Partial<UpstreamControl>;
  return (
    <div className={`ctl${focus ? " focus" : ""}`} id={`c-${domId(ctl.id)}`}>
      <button type="button" className="ctlh" onClick={onToggle} aria-expanded={open}>
        <span className={`caret${open ? " open" : ""}`}>▶</span>
        <span style={{ flex: 1 }}>
          <strong style={{ color: "#1f3864", marginRight: 6 }}>{ctl.id}</strong>
          <span style={{ fontWeight: 600 }}>{ctl.title}</span>
          {ctl.derived && <span className="badge b-syn">Synthesised</span>}
          {ctl.everyAgentMinimum && <span className="badge b-min">Every-agent minimum</span>}
          {up.supportsFamily && <span className="badge">Supports {up.supportsFamily}</span>}
          <span className="small muted" style={{ display: "block" }}>
            {ctl.owners.join(", ")} · {ctl.nature} · {ctl.minTier ? `from Tier ${ctl.minTier}` : "vendor evidence"} · {ctl.maturity}
            {ctl.reportRef ? ` · doc ${ctl.reportRef}` : ""}
          </span>
          <span style={{ display: "block" }} onClick={(e) => e.stopPropagation()}>
            <CatChips ids={ctl.riskRefs} onPick={onCat} selected={cats} />
          </span>
        </span>
      </button>
      {open && (
        <div className="ctlb">
          <div className="kv">
            <div>Rationale</div>
            <div>{ctl.rationale}</div>
            <div>Implementation notes</div>
            <div><Md text={ctl.description} nav={nav} /></div>
            <div>Who carries it</div>
            <div>
              {ctl.whoNote}
              <ul className="tight small">
                {AGENT_TYPES.map((a) => (
                  <li key={a.id} className={contains(ctl.agentTypes, a.id) ? "" : "muted"}>
                    <strong>{a.label}:</strong>{" "}
                    {contains(ctl.agentTypes, a.id)
                      ? a.carrier
                      : "Provider-side runtime control; not available to open/ambient agents (doc §12.1(6)). The deployer needs an equivalent."}
                  </li>
                ))}
              </ul>
            </div>
            <div>Tier expectation</div>
            <div>
              {ctl.minTier ? (
                <>
                  Expected from <strong>Tier {ctl.minTier}</strong> upward
                  {ctl.tierBasis === "floor" ? " (named in the document's §13.2 tier floor)" : " (assigned in this realignment; calibrate in consultation)"}.
                  {ctl.everyAgentMinimum ? " Also part of the document's every-agent minimum, scaled to tier." : ""}
                </>
              ) : (
                <>Lab-side control: ask vendors for evidence, especially at Tier 3 and Tier 4.</>
              )}
              {family && (
                <div className="ladder">
                  {family.tierLadder.map((t, i) => (
                    <div key={i} className={`rung${ctl.minTier !== null && i + 1 >= ctl.minTier ? " req" : ""}${selTier === i + 1 ? " sel" : ""}`}>
                      <b>Tier {i + 1}{i === 1 ? " (NASSCOM Tier 2 req.)" : ""}</b>
                      {t}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>Lifecycle</div>
            <div>{ctl.lifecycle.map((s) => `${s} (${LOOP[s]})`).join(" · ")}</div>
            <div>Risk refs</div>
            <div><CatChips ids={ctl.riskRefs} onPick={onCat} selected={cats} /></div>
            <div>Sources</div>
            <div><SourceList sources={ctl.sources} /></div>
            <div>Traceability</div>
            <div className="small">
              {ctl.reportRef ? <>Document control <Md text={ctl.reportRef} nav={nav} /> (category {ctl.reportCategory})</> : <>Synthesised from <Md text={ctl.derivedFrom.join(", ")} nav={nav} /></>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// Page
// ===========================================================================

export default function AgenticControlsPage(): React.ReactElement {
  const init = useMemo(readHash, []);
  const [tab, setTab] = useState<TabId>(init.tab);
  const [filters, setFilters] = useState<Filters>(init.filters);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [focus, setFocus] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<string | null>(null);

  useEffect(() => { writeHash(tab, filters); }, [tab, filters]);
  useEffect(() => {
    const target = focus ? `c-${domId(focus)}` : anchor;
    if (!target || typeof document === "undefined") return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(target);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
    return () => window.clearTimeout(t);
  }, [focus, anchor, tab]);

  const active = isActive(filters);
  const famResults = useMemo(
    () => CONTROL_FAMILIES.map((f) => ({ family: f, controls: f.controls.filter((c) => matchControl(c, filters, true)) })),
    [filters],
  );
  const labResults = useMemo(() => UPSTREAM_LAB_CONTROLS.filter((c) => matchControl(c, filters, false)), [filters]);
  const matrix = useMemo(() => coverageMatrix(filters), [filters]);
  const shown = famResults.reduce((n, r) => n + r.controls.length, 0);

  const set = (patch: Partial<Filters>): void => setFilters((f) => ({ ...f, ...patch }));
  const toggleCat = (n: number): void =>
    setFilters((f) => ({ ...f, cats: contains(f.cats, n) ? f.cats.filter((x) => x !== n) : f.cats.concat([n]).sort((a, b) => a - b) }));
  const isOpen = (id: string): boolean => open[id] === true;
  const toggle = (id: string): void => setOpen((o) => ({ ...o, [id]: !o[id] }));

  const expandFamilies = (codes: string[], withControls: boolean, f: Filters): void => {
    const o: Record<string, boolean> = {};
    CONTROL_FAMILIES.forEach((fam) => {
      if (!contains(codes, fam.code)) return;
      o[fam.code] = true;
      if (withControls) fam.controls.forEach((c) => { if (matchControl(c, f, true)) o[c.id] = true; });
    });
    setOpen(o);
  };
  const filterToCategory = (n: number, famCode?: string): void => {
    const f: Filters = { ...EMPTY, cats: [n] };
    setFilters(f);
    setTab("families");
    setFocus(null);
    const codes = famCode ? [famCode] : CONTROL_FAMILIES.filter((fam) => fam.controls.some((c) => contains(c.riskRefs, n))).map((x) => x.code);
    expandFamilies(codes, !!famCode, f);
    setAnchor(famCode ? `cf-${domId(famCode)}` : "fam-top");
  };
  const expandAll = (): void => {
    const o: Record<string, boolean> = {};
    famResults.forEach((r) => { o[r.family.code] = true; r.controls.forEach((c) => { o[c.id] = true; }); });
    labResults.forEach((c) => { o[c.id] = true; });
    FAILURE_TAXONOMY.forEach((c) => { o["fc" + c.id] = true; });
    setOpen(o);
  };
  const collapseAll = (): void => setOpen({});

  const nav: Nav = {
    toControl: (rid) => {
      const r = REPORT_INDEX[rid];
      const id = r ? r.id : rid;
      const upstream = r ? r.upstream : id.indexOf("UP-") === 0;
      setFilters({ ...EMPTY, cats: [] });
      setTab(upstream ? "lab" : "families");
      const fam = CONTROL_FAMILY[id];
      setOpen((o) => ({ ...o, [id]: true, ...(fam ? { [fam]: true } : {}) }));
      setAnchor(null);
      setFocus(id);
    },
    toCategory: (n) => {
      setTab("taxonomy");
      setOpen((o) => ({ ...o, ["fc" + n]: true }));
      setFocus(null);
      setAnchor(`fc-${n}`);
    },
    toFamily: (code) => {
      setTab("families");
      setOpen((o) => ({ ...o, [code]: true }));
      setFocus(null);
      setAnchor(`cf-${domId(code)}`);
    },
    toTab: (t, a) => { setTab(t); setFocus(null); setAnchor(a || null); },
  };

  const sideLinks = SIDE[tab];

  return (
    <div className="acp2">
      <style>{CSS}</style>
      <div className="top">
        <h1>Technical Controls for Agentic AI Systems</h1>
        <div className="sub">
          What frontier labs, platforms and enterprises actually implement, and where the gaps lie. Realigned to NASSCOM's
          18 failure categories and 14 control families.
        </div>
        <nav className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`tab${tab === t.id ? " on" : ""}`} onClick={() => nav.toTab(t.id, "top-" + t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="wrap">
        <aside className="side" aria-label="On this tab">
          <h4>On this tab</h4>
          {sideLinks.map((l) => (
            <a key={l.id} className={l.sm ? "sm" : ""} onClick={() => { setFocus(null); setAnchor(l.id); }}>{l.label}</a>
          ))}
          {tab === "families" && (
            <>
              <h4 style={{ marginTop: 10 }}>Families</h4>
              {famResults.map((r) => (
                <a key={r.family.code} className="sm" onClick={() => nav.toFamily(r.family.code)} style={{ opacity: active && r.controls.length === 0 ? 0.45 : 1 }}>
                  {r.family.code} {r.family.name} ({r.controls.length})
                </a>
              ))}
            </>
          )}
          <h4 style={{ marginTop: 10 }}>Jump to</h4>
          {TABS.filter((t) => t.id !== tab).map((t) => (
            <a key={t.id} className="sm" onClick={() => nav.toTab(t.id, "top-" + t.id)}>{t.label}</a>
          ))}
        </aside>
        <main>
          {(tab === "families" || tab === "lab") && (
            <FilterBar
              filters={filters} set={set} toggleCat={toggleCat} clear={() => setFilters({ ...EMPTY, cats: [] })}
              count={tab === "families" ? `${shown} of ${ALL_CONTROLS.length} controls in ${famResults.filter((r) => r.controls.length > 0).length} families` : `${labResults.length} of ${UPSTREAM_LAB_CONTROLS.length} upstream lab controls`}
              expandAll={expandAll} collapseAll={collapseAll} tierNote={tab === "lab"}
            />
          )}
          {tab === "overview" && <Overview nav={nav} />}
          {tab === "families" && (
            <div id="fam-top">
              <h2 id="top-families">Control families</h2>
              <p className="muted small">
                Every recommended control from the document, re-expressed through the 14 control families. Expand a family, then a
                control, for its rationale, implementation notes, who carries it, tier expectation, risk refs and sources.
                Chips filter by failure category, and family and document IDs in the text are links.
              </p>
              {famResults.map(({ family: f, controls }) => (
                <div key={f.code} id={`cf-${domId(f.code)}`} className={`acc${active && controls.length === 0 ? " dim" : ""}`}>
                  <button type="button" className="acch" onClick={() => toggle(f.code)} aria-expanded={isOpen(f.code)}>
                    <span className={`caret${isOpen(f.code) ? " open" : ""}`}>▶</span>
                    <span style={{ flex: 1 }}>
                      <strong style={{ fontSize: 16, color: "#1f3864" }}>{f.code} · {f.name}</strong>
                      <span className="badge">{f.nature}</span>
                      <span className="small muted" style={{ display: "block" }}>
                        Owner: {f.owner} · Tier 2 requirement: <strong>{f.tier2Requirement}</strong> · {active ? `${controls.length} of ${f.controls.length}` : f.controls.length} controls
                      </span>
                    </span>
                  </button>
                  {isOpen(f.code) && (
                    <div className="accb">
                      <p style={{ marginTop: 10 }}>{f.explanation}</p>
                      <div className="small muted" style={{ fontWeight: 600 }}>Tier ladder (Tier 2 = NASSCOM-given requirement; others proposed)</div>
                      <div className="ladder">
                        {f.tierLadder.map((t, i) => (
                          <div key={i} className={`rung${i === 1 ? " req" : ""}${filters.tier === i + 1 ? " sel" : ""}`}><b>Tier {i + 1}</b>{t}</div>
                        ))}
                      </div>
                      <div className="small" style={{ margin: "6px 0" }}>
                        Addresses: <CatChips ids={FAILURE_TAXONOMY.filter((c) => (matrix[f.code][c.id] || 0) > 0).map((c) => c.id)} onPick={(n) => filterToCategory(n, f.code)} selected={filters.cats} />
                      </div>
                      {controls.length === 0 ? (
                        <div className="empty">No controls in this family match the current filters.</div>
                      ) : (
                        controls.map((c) => (
                          <ControlCard key={c.id} ctl={c} family={f} open={isOpen(c.id)} onToggle={() => toggle(c.id)} nav={nav} onCat={toggleCat} focus={focus === c.id} selTier={filters.tier} cats={filters.cats} />
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {tab === "taxonomy" && <TaxonomyTab nav={nav} open={open} toggle={toggle} filterTo={filterToCategory} />}
          {tab === "matrix" && <MatrixTab nav={nav} matrix={matrix} filters={filters} filterTo={filterToCategory} />}
          {tab === "carry" && <CarryTab nav={nav} />}
          {tab === "gaps" && <GapsTab nav={nav} filterTo={filterToCategory} />}
          {tab === "nasscom" && <NasscomTab nav={nav} />}
          {tab === "implications" && <ImplicationsTab nav={nav} />}
          {tab === "lab" && (
            <div>
              <h2 id="top-lab">Upstream lab controls (context)</h2>
              <p className="muted small">
                Controls applied by model developers in training, release or lab operations: categories A and B, plus C13 weight
                security. Deployers cannot implement them but should ask for evidence of them. Each one names the family it best
                supports. The tier filter does not apply here.
              </p>
              {labResults.length === 0 && <div className="empty">No upstream controls match the current filters.</div>}
              {labResults.map((c) => (
                <ControlCard key={c.id} ctl={c} family={familyByCode(c.supportsFamily)} open={isOpen(c.id)} onToggle={() => toggle(c.id)} nav={nav} onCat={toggleCat} focus={focus === c.id} selTier={0} cats={filters.cats} />
              ))}
              <h3 id="lab-notes">What the document says about categories A and B</h3>
              {DOCUMENT.cats.filter((c) => c.letter === "A" || c.letter === "B").map((c) => (
                <div className="card" key={c.letter}>
                  <strong>{c.letter}: {c.title}</strong>
                  <p><Md text={c.intro} nav={nav} /></p>
                  {c.notes.map((n, i) => <p key={i}><Md text={n} nav={nav} /></p>)}
                </div>
              ))}
            </div>
          )}
          {tab === "sources" && <SourcesTab nav={nav} />}
        </main>
      </div>
    </div>
  );
}

const SIDE: Record<TabId, { id: string; label: string; sm?: boolean }[]> = {
  overview: [
    { id: "top-overview", label: "About this page" }, { id: "ov-exec", label: "Executive summary" },
    { id: "ov-layers", label: "Five-layer view" }, { id: "ov-glance", label: "Families at a glance" },
    { id: "ov-adds", label: "What the document adds" }, { id: "ov-legend", label: "Legend" },
  ],
  families: [{ id: "fam-top", label: "All families" }],
  taxonomy: [{ id: "top-taxonomy", label: "18 failure categories" }].concat(
    FAILURE_TAXONOMY.map((c) => ({ id: `fc-${c.id}`, label: `${c.id}. ${c.name}`, sm: true })),
  ).concat([{ id: "tax-notes", label: "Notes from §13.4" }]),
  matrix: [{ id: "top-matrix", label: "Families × 18 categories" }, { id: "mx-notes", label: "Reading the matrix" }],
  carry: [
    { id: "top-carry", label: "Comparison matrix (§11)" }, { id: "carry-labs", label: "Lab-by-lab snapshot" },
    { id: "carry-owners", label: "Owners per family" }, { id: "carry-cross", label: "A–H → CF crosswalk" },
  ],
  gaps: [
    { id: "top-gaps", label: "Gaps" }, { id: "gap-12-1", label: "12.1 Lab → enterprise", sm: true },
    { id: "gap-12-2", label: "12.2 Enterprise → lab", sm: true }, { id: "gap-12-3", label: "12.3 Platform layer", sm: true },
  ],
  nasscom: [
    { id: "top-nasscom", label: "NASSCOM frameworks" }, { id: "nm-scales", label: "13.1 SCALES", sm: true },
    { id: "nm-context", label: "13.2 Contextual risk & tiers", sm: true }, { id: "nm-ladder", label: "Tier ladder by family", sm: true },
    { id: "nm-trust", label: "13.3 TRUSTABLE", sm: true },
  ],
  implications: [{ id: "top-implications", label: "12 implications" }],
  lab: [{ id: "top-lab", label: "Upstream lab controls" }, { id: "lab-notes", label: "Categories A and B" }],
  sources: [
    { id: "top-sources", label: "Caveats" }, { id: "src-page", label: "Notes on this page" },
    { id: "src-fw", label: "Framework crosswalk" }, { id: "src-doc", label: "Principal sources" },
  ],
};

// ===========================================================================
// Filter bar
// ===========================================================================

function FilterBar({
  filters, set, toggleCat, clear, count, expandAll, collapseAll, tierNote,
}: {
  filters: Filters; set: (p: Partial<Filters>) => void; toggleCat: (n: number) => void; clear: () => void; count: string;
  expandAll: () => void; collapseAll: () => void; tierNote: boolean;
}): React.ReactElement {
  const [showCats, setShowCats] = useState<boolean>(filters.cats.length > 0);
  return (
    <div className="fbar" role="search">
      <div className="frow">
        <input type="search" placeholder="Search controls, sources, IDs…" value={filters.q} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set({ q: e.target.value })} aria-label="Search" />
        <button type="button" className={`btn${filters.cats.length ? " pri" : ""}`} onClick={() => setShowCats(!showCats)} aria-expanded={showCats}>
          Failure categories{filters.cats.length ? ` (${filters.cats.length})` : ""} {showCats ? "▴" : "▾"}
        </button>
        <label>Owner
          <select value={filters.owner} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set({ owner: e.target.value as Owner | "" })}>
            <option value="">All</option>
            {OWNERS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <label>Nature
          <select value={filters.nature} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set({ nature: e.target.value as Nature | "" })}>
            <option value="">All</option>
            {NATURES.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <label title={tierNote ? "Not applied to upstream lab controls" : "Controls expected at or below this tier"}>Tier
          <select value={String(filters.tier)} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set({ tier: Number(e.target.value) })}>
            <option value="0">Any</option>
            {TIERS.map((t) => <option key={t.tier} value={t.tier}>{t.name}</option>)}
          </select>
        </label>
        <label>Stage
          <select value={filters.stage} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set({ stage: e.target.value as LifecycleStage | "" })}>
            <option value="">All</option>
            {STAGES.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <label>Agent type
          <select value={filters.agent} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set({ agent: e.target.value as AgentType | "" })}>
            <option value="">All</option>
            {AGENT_TYPES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </label>
      </div>
      <div className="frow" style={{ marginTop: 6 }}>
        <span className="count" aria-live="polite">Showing {count}</span>
        <button type="button" className="btn" onClick={expandAll}>Expand all</button>
        <button type="button" className="btn" onClick={collapseAll}>Collapse all</button>
        <button type="button" className="btn" onClick={clear} disabled={!isActive(filters)}>Clear filters</button>
        {filters.cats.length > 0 && <span className="small muted">Category filter: any of the selected</span>}
      </div>
      {showCats && (
        <div className="catpick">
          {FAILURE_TAXONOMY.map((c) => (
            <button key={c.id} type="button" className={`chip${c.isNew ? " new" : ""}${contains(filters.cats, c.id) ? " on" : ""}`} onClick={() => toggleCat(c.id)} title={c.question}>
              {c.id}. {c.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// Tabs
// ===========================================================================

function Overview({ nav }: { nav: Nav }): React.ReactElement {
  const det = ALL_CONTROLS.filter((c) => c.nature === "Deterministic").length;
  return (
    <div>
      <h2 id="top-overview">About this page</h2>
      <div className="card">
        <p style={{ marginTop: 0 }}>
          This page carries the whole research document into NASSCOM's structure. The <strong>14 control families</strong> (CF-1
          to CF-14) organise every recommended control. Each control is mapped to the <strong>18-category Agentic AI Failure
          Taxonomy</strong> and cross-walked to OWASP (Agentic Top 10 2026, LLM Top 10 2025), MITRE ATLAS, NIST, CSA, ISO/IEC,
          the EU AI Act, IMDA and the labs' frontier frameworks. The document's original categories A–H survive as a crosswalk
          on <a onClick={() => nav.toTab("carry", "carry-cross")}>Who Carries What</a>.
        </p>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Prepared for Sundar Narayanan, for NASSCOM's Agentic AI Governance Guidance. Research as of 16 October 2026; realigned
          12 November 2026. Figures from labs and vendors are self-reported unless stated.
        </p>
      </div>
      <div className="kpis">
        <div className="kpi"><b>14</b>control families</div>
        <div className="kpi"><b>{ALL_CONTROLS.length}</b>family controls</div>
        <div className="kpi"><b>{UPSTREAM_LAB_CONTROLS.length}</b>upstream lab controls</div>
        <div className="kpi"><b>18</b>failure categories</div>
        <div className="kpi"><b>{det}</b>deterministic controls</div>
        <div className="kpi"><b>{ALL_CONTROLS.filter((c) => c.derived).length}</b>synthesised controls</div>
      </div>
      <h2 id="ov-exec">Executive summary</h2>
      {DOCUMENT.execs.map((e, i) => (
        <div className="card" key={i}>
          <div><strong>{i + 1}.</strong> <Md text={e.text} nav={nav} /></div>
          <div className="small" style={{ marginTop: 6 }}>Families: <FamChips codes={e.families} nav={nav} /></div>
        </div>
      ))}
      <h2 id="ov-layers">Where controls live: a five-layer view</h2>
      <p><Md text={DOCUMENT.layers.intro} nav={nav} /></p>
      <div className="tw">
        <table>
          <thead><tr>{DOCUMENT.layers.table.header.map((h, i) => <th key={i}>{h}</th>)}<th>Control families</th></tr></thead>
          <tbody>
            {DOCUMENT.layers.table.rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => <td key={j}><Md text={c} nav={nav} /></td>)}
                <td>{DOCUMENT.layers.families[i].length ? <FamChips codes={DOCUMENT.layers.families[i]} nav={nav} /> : <FamChips codes={["LAB"]} nav={nav} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p><Md text={DOCUMENT.layers.after} nav={nav} /></p>
      <h2 id="ov-glance">Control families at a glance</h2>
      <div className="tw">
        <table>
          <thead><tr><th>Code</th><th>Control family</th><th>Owner (RACI)</th><th>Tier 2 requirement</th><th>Nature</th><th>Controls</th><th>Main failure categories</th></tr></thead>
          <tbody>
            {CONTROL_FAMILIES.map((f) => {
              const m = coverageMatrix()[f.code];
              const top = FAILURE_TAXONOMY.map((c) => c.id).filter((n) => m[n] > 0).sort((a, b) => m[b] - m[a]).slice(0, 4);
              return (
                <tr key={f.code}>
                  <td><a onClick={() => nav.toFamily(f.code)}>{f.code}</a></td>
                  <td>{f.name}</td><td>{f.owner}</td><td>{f.tier2Requirement}</td><td>{f.nature}</td><td>{f.controls.length}</td>
                  <td>{top.map((n) => <span key={n} className="chip" onClick={() => nav.toCategory(n)}>{n}</span>)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h2 id="ov-adds">What the document adds to the landscape brief</h2>
      <Blocks blocks={DOCUMENT.adds} nav={nav} />
      <h2 id="ov-legend">Legend</h2>
      <Blocks blocks={DOCUMENT.legend} nav={nav} />
      <p className="small muted">
        Agent types used in filters: coding agents, engineered agents, platform (UI) agents and open/ambient autonomous agents,
        following the guidance's scope and the document's implication 11.
      </p>
    </div>
  );
}

function TaxonomyTab({ nav, open, toggle, filterTo }: { nav: Nav; open: Record<string, boolean>; toggle: (id: string) => void; filterTo: (n: number, fam?: string) => void }): React.ReactElement {
  return (
    <div>
      <h2 id="top-taxonomy">NASSCOM Agentic AI Failure Taxonomy (18 categories)</h2>
      <p className="muted small">
        Questions and failure types for categories 1–14 are from the NASSCOM guidance. Categories 15–18 are new. Their questions
        and markers come from NASSCOM's working list, and their descriptions are drafted for consultation. Expand a category to see
        the controls that address it.
      </p>
      {FAILURE_TAXONOMY.map((c) => {
        const id = "fc" + c.id;
        const fams = CONTROL_FAMILIES.map((f) => ({ f, cs: f.controls.filter((x) => contains(x.riskRefs, c.id)) })).filter((x) => x.cs.length > 0);
        const ups = UPSTREAM_LAB_CONTROLS.filter((x) => contains(x.riskRefs, c.id));
        const n = fams.reduce((a, x) => a + x.cs.length, 0);
        return (
          <div className="acc" id={`fc-${c.id}`} key={c.id}>
            <button type="button" className="acch" onClick={() => toggle(id)} aria-expanded={open[id] === true}>
              <span className={`caret${open[id] ? " open" : ""}`}>▶</span>
              <span style={{ flex: 1 }}>
                <strong style={{ color: "#1f3864" }}>{c.id}. {c.name}</strong>
                {c.isNew && <span className="badge b-new">New</span>}
                {c.descriptionDrafted && <span className="badge b-draft">Description drafted</span>}
                <span className="small muted" style={{ display: "block" }}>{c.question} · {n} family controls in {fams.length} families · {ups.length} lab controls</span>
              </span>
            </button>
            {open[id] && (
              <div className="accb">
                {c.description && <p>{c.description}</p>}
                <p className="small"><strong>Failure types:</strong> {c.failureTypes.join("; ")}</p>
                {c.reportView.note ? (
                  <div className="note"><Md text={c.reportView.note} nav={nav} /></div>
                ) : (
                  <div className="tw"><table>
                    <thead><tr><th>Deterministic controls (doc §13.4)</th><th>Probabilistic controls</th><th>Main owner</th><th>Coverage today</th></tr></thead>
                    <tbody><tr>
                      <td><Md text={c.reportView.deterministic || ""} nav={nav} /></td>
                      <td><Md text={c.reportView.probabilistic || ""} nav={nav} /></td>
                      <td><Md text={c.reportView.owner || ""} nav={nav} /></td>
                      <td><Md text={c.reportView.coverage || ""} nav={nav} /></td>
                    </tr></tbody>
                  </table></div>
                )}
                <div style={{ margin: "6px 0" }}>
                  <button type="button" className="btn pri" onClick={() => filterTo(c.id)}>Show these controls in Control Families</button>
                </div>
                {fams.map(({ f, cs }) => (
                  <div key={f.code} className="small" style={{ margin: "4px 0" }}>
                    <button type="button" className="chip fam" onClick={() => filterTo(c.id, f.code)}>{f.code} {f.name}</button>
                    {cs.map((x, i) => <span key={x.id}>{i > 0 ? " · " : ""}<a onClick={() => nav.toControl(x.id)}>{x.id} {x.title}</a></span>)}
                  </div>
                ))}
                {ups.length > 0 && (
                  <div className="small" style={{ margin: "4px 0" }}>
                    <span className="chip fam" onClick={() => nav.toTab("lab")}>Lab (upstream)</span>
                    {ups.map((x, i) => <span key={x.id}>{i > 0 ? " · " : ""}<a onClick={() => nav.toControl(x.id)}>{x.reportRef} {x.title}</a></span>)}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
      <h2 id="tax-notes">Notes from the document's §13.4 (14-category analysis)</h2>
      <Blocks blocks={DOCUMENT.taxNotes} nav={nav} />
      <div className="note">
        Three of the four taxonomy additions suggested in §13.4 now exist as categories 15 (weaponisation and misuse), 16
        (containment and evaluation-environment failure) and 17 (deception and unfaithful self-reporting). Category 18 (consent,
        revocation and conduct toward third parties) goes beyond the document's suggestions.
      </div>
    </div>
  );
}

function heat(n: number): React.CSSProperties {
  if (n <= 0) return { background: "#f3f5f9", color: "#b8bfcc" };
  const a = Math.min(0.18 + n * 0.16, 0.92);
  return { background: `rgba(47,111,222,${a})`, color: a > 0.5 ? "#fff" : "#1b2433" };
}

function MatrixTab({ nav, matrix, filters, filterTo }: { nav: Nav; matrix: Record<string, Record<number, number>>; filters: Filters; filterTo: (n: number, fam?: string) => void }): React.ReactElement {
  const totals: Record<number, number> = {};
  FAILURE_TAXONOMY.forEach((c) => { totals[c.id] = CONTROL_FAMILIES.reduce((a, f) => a + (matrix[f.code][c.id] || 0), 0); });
  const nonCat = { ...filters, cats: [] };
  return (
    <div>
      <h2 id="top-matrix">Coverage matrix: control families × 18 failure categories</h2>
      <p className="muted small">
        Each cell counts the controls in a family that address a category. Click a cell to open that family filtered to the
        category, a column header for the category, or a family name for the family.
        {isActive(nonCat) ? " Owner, nature, tier, stage, agent-type and search filters set on the Control Families tab also apply here." : ""}
      </p>
      <div className="tw">
        <table className="matrix">
          <thead>
            <tr>
              <th className="fn">Family</th>
              {FAILURE_TAXONOMY.map((c) => (
                <th key={c.id} title={`${c.id}. ${c.name}`}><button type="button" onClick={() => nav.toCategory(c.id)}>{c.id}</button></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CONTROL_FAMILIES.map((f) => (
              <tr key={f.code}>
                <td className="fn"><a onClick={() => nav.toFamily(f.code)}><strong>{f.code}</strong> {f.name}</a></td>
                {FAILURE_TAXONOMY.map((c) => {
                  const n = matrix[f.code][c.id] || 0;
                  return (
                    <td key={c.id}>
                      <button type="button" className={`cell${contains(filters.cats, c.id) ? " sel" : ""}`} style={heat(n)} disabled={n === 0} title={`${f.code} × ${c.id}. ${c.name}: ${n} control(s)`} onClick={() => filterTo(c.id, f.code)}>
                        {n > 0 ? n : "·"}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <td className="fn"><strong>Total (families)</strong></td>
              {FAILURE_TAXONOMY.map((c) => <td key={c.id}><strong>{totals[c.id]}</strong></td>)}
            </tr>
            <tr>
              <td className="fn"><a onClick={() => nav.toTab("lab")}><em>Upstream lab controls</em></a></td>
              {FAILURE_TAXONOMY.map((c) => {
                const n = matrix.LAB[c.id] || 0;
                return <td key={c.id}><button type="button" className="cell" style={heat(n)} disabled={n === 0} title={`Lab controls × ${c.name}: ${n}`} onClick={() => nav.toCategory(c.id)}>{n > 0 ? n : "·"}</button></td>;
              })}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="small" style={{ margin: "6px 0" }}>
        {FAILURE_TAXONOMY.map((c) => <span key={c.id} className="chip" onClick={() => nav.toCategory(c.id)}>{c.id}. {c.name}</span>)}
      </div>
      <h3 id="mx-notes">Reading the matrix</h3>
      <ul>
        <li>Thinnest coverage in published controls: <a onClick={() => nav.toCategory(8)}>8. Communication & Interface</a>, then 4, 9, 10 and 16. Reliability failures in communication fall to conventional software engineering (doc §13.4).</li>
        <li><a onClick={() => nav.toCategory(4)}>4. Model Behaviour</a> is addressed mainly by upstream lab controls (alignment training, audits). Families mostly cap its impact rather than prevent it.</li>
        <li><a onClick={() => nav.toCategory(17)}>17. Deception & unfaithful self-reporting</a> depends on independent records (CF-10) and probabilistic monitoring (CF-11), which AISI found evadable.</li>
        <li>Counts show breadth, not strength. One deterministic control (e.g. CF-6 egress) can matter more than several probabilistic ones.</li>
      </ul>
    </div>
  );
}

function CarryTab({ nav }: { nav: Nav }): React.ReactElement {
  const cmp = DOCUMENT.comparison;
  return (
    <div>
      <h2 id="top-carry">Who carries each category today (document §11)</h2>
      <p><Md text={cmp.intro} nav={nav} /></p>
      <DocTable header={cmp.table.header} rows={cmp.table.rows} nav={nav} famColumn />
      <h3 id="carry-labs">Lab-by-lab snapshot</h3>
      <p><Md text={cmp.labIntro} nav={nav} /></p>
      <DocTable header={cmp.labTable.header} rows={cmp.labTable.rows} nav={nav} famColumn />
      <h3 id="carry-owners">Owners per control family (count of controls by owner)</h3>
      <div className="tw"><table>
        <thead><tr><th>Family</th><th>RACI owner</th>{OWNERS.map((o) => <th key={o}>{o}</th>)}</tr></thead>
        <tbody>
          {CONTROL_FAMILIES.map((f) => (
            <tr key={f.code}>
              <td><a onClick={() => nav.toFamily(f.code)}>{f.code}</a> {f.name}</td><td>{f.owner}</td>
              {OWNERS.map((o) => <td key={o}>{f.controls.filter((c) => contains(c.owners, o)).length || "·"}</td>)}
            </tr>
          ))}
        </tbody>
      </table></div>
      <h3 id="carry-cross">Crosswalk: document categories A–H → control families</h3>
      <p className="muted small">The document's eight categories, re-expressed through the families. Each document control shows where it now sits.</p>
      {DOCUMENT.cats.map((cat) => {
        const items = ALL_CONTROLS.filter((c) => c.reportRef && c.reportRef.charAt(0) === cat.letter).map((c) => ({ ref: c.reportRef as string, id: c.id, title: c.title, fam: CONTROL_FAMILY[c.id], sup: "" }))
          .concat(UPSTREAM_LAB_CONTROLS.filter((c) => c.reportRef && c.reportRef.charAt(0) === cat.letter).map((c) => ({ ref: c.reportRef as string, id: c.id, title: c.title, fam: "LAB", sup: c.supportsFamily })));
        items.sort((a, b) => Number(a.ref.replace(/\D/g, "")) - Number(b.ref.replace(/\D/g, "")));
        const fams: string[] = [];
        items.forEach((x) => { if (!contains(fams, x.fam)) fams.push(x.fam); });
        return (
          <div className="card" key={cat.letter}>
            <strong>Category {cat.letter}: {cat.title}</strong>
            <div className="small" style={{ margin: "4px 0" }}>Now in: <FamChips codes={fams.sort((a, b) => famOrder(a) - famOrder(b))} nav={nav} /></div>
            <p className="small"><Md text={cat.intro} nav={nav} /></p>
            <div className="tw"><table>
              <thead><tr><th>Doc ID</th><th>Control</th><th>Now</th></tr></thead>
              <tbody>{items.map((x) => (
                <tr key={x.ref}><td>{x.ref}</td><td><a onClick={() => nav.toControl(x.id)}>{x.title}</a></td><td>{x.fam === "LAB" ? `Lab controls appendix (supports ${x.sup})` : x.id}</td></tr>
              ))}</tbody>
            </table></div>
            {cat.notes.map((n, i) => <p key={i} className="small"><Md text={n} nav={nav} /></p>)}
          </div>
        );
      })}
    </div>
  );
}

function GapsTab({ nav, filterTo }: { nav: Nav; filterTo: (n: number, fam?: string) => void }): React.ReactElement {
  return (
    <div>
      <h2 id="top-gaps">Gaps (document §12)</h2>
      <p className="muted small">Each gap is tagged with the families that should close it and the failure categories it leaves exposed. Click a chip to go there.</p>
      {DOCUMENT.gaps.map((g) => (
        <div key={g.id}>
          <h3 id={`gap-${domId(g.id)}`}>{g.id} {g.title}</h3>
          {g.items.map((it, i) => (
            <div className="card" key={i}>
              <div><Md text={it.text} nav={nav} /></div>
              <div className="small" style={{ marginTop: 6 }}>
                Families: <FamChips codes={it.families} nav={nav} /> Exposed categories: <CatChips ids={it.categories} onPick={(n) => filterTo(n)} />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function NasscomTab({ nav }: { nav: Nav }): React.ReactElement {
  const ctxTables = DOCUMENT.context.filter((b) => b.type === "table");
  const ctxParas = DOCUMENT.context.filter((b) => b.type === "para");
  return (
    <div>
      <h2 id="top-nasscom">Mapping to the NASSCOM frameworks</h2>
      <p className="muted small">
        Document §13, with a "Control families (realigned)" column added to each table. The column is derived from the document
        control IDs cited in the row.
      </p>
      <h3 id="nm-scales">13.1 SCALES: which controls address each characteristic</h3>
      <Blocks blocks={DOCUMENT.scales} nav={nav} famColumn />
      <h3 id="nm-context">13.2 Contextual Risk & Impact: dimensions, tiers and the technical floor</h3>
      {ctxParas[0] && <Blocks blocks={[ctxParas[0]]} nav={nav} />}
      {ctxTables[0] && <Blocks blocks={[ctxTables[0]]} nav={nav} famColumn />}
      {ctxParas[1] && <Blocks blocks={[ctxParas[1]]} nav={nav} />}
      {ctxTables[1] && <Blocks blocks={[ctxTables[1]]} nav={nav} famColumn />}
      <h3 id="nm-ladder">Tier ladder by control family</h3>
      <p className="muted small">Tier 2 is the NASSCOM-given requirement. Tiers 1, 3 and 4 are proposals derived from the document's tier floor, for calibration in consultation.</p>
      <div className="tw"><table>
        <thead><tr><th>Family</th>{TIERS.map((t) => <th key={t.tier}>{t.name}<div style={{ fontWeight: 400, fontSize: 11, opacity: 0.85 }}>{t.focus}</div></th>)}</tr></thead>
        <tbody>{CONTROL_FAMILIES.map((f) => (
          <tr key={f.code}>
            <td><a onClick={() => nav.toFamily(f.code)}><strong>{f.code}</strong></a> {f.name}</td>
            {f.tierLadder.map((t, i) => <td key={i} style={i === 1 ? { background: "#eefaf3" } : undefined}>{i === 1 ? <strong>{f.tier2Requirement}: </strong> : null}{t.replace(new RegExp("^" + f.tier2Requirement + ":\\s*"), "")}</td>)}
          </tr>
        ))}</tbody>
      </table></div>
      <h3 id="nm-trust">13.3 TRUSTABLE: letters, meanings and verifiable controls</h3>
      <Blocks blocks={DOCUMENT.trust} nav={nav} famColumn />
    </div>
  );
}

function ImplicationsTab({ nav }: { nav: Nav }): React.ReactElement {
  return (
    <div>
      <h2 id="top-implications">Implications for the NASSCOM Agentic AI Governance Guidance</h2>
      <p><Md text={DOCUMENT.implIntro} nav={nav} /></p>
      {DOCUMENT.impl.map((im, i) => (
        <div className="card" key={i} id={`impl-${i + 1}`}>
          <div><strong>{i + 1}.</strong> <Md text={im.text} nav={nav} /></div>
          {im.sub.length > 0 && <ul className="tight">{im.sub.map((s, j) => <li key={j}><Md text={s} nav={nav} /></li>)}</ul>}
          {im.tail.map((t, j) => <p key={j} style={{ margin: "6px 0" }}><Md text={t} nav={nav} /></p>)}
          <div className="small" style={{ marginTop: 6 }}>Families: <FamChips codes={im.families} nav={nav} /></div>
        </div>
      ))}
    </div>
  );
}

function SourcesTab({ nav }: { nav: Nav }): React.ReactElement {
  const kinds: SourceKind[] = ["owasp", "mitre", "nist", "csa", "standard", "regulation", "government", "lab"];
  return (
    <div>
      <h2 id="top-sources">Caveats and verification notes (document §15)</h2>
      <ul>{DOCUMENT.caveats.map((c, i) => <li key={i} style={{ margin: "5px 0" }}><Md text={c} nav={nav} /></li>)}</ul>
      <h3 id="src-page">Notes on this realigned page</h3>
      <ul>
        <li>Mapping controls to failure categories and families is analytical judgement against the failure types in the taxonomy.</li>
        <li>Descriptions of categories 15–18 are drafted and are not NASSCOM text.</li>
        <li>Tier expectations marked "assigned in this realignment" and the tier ladders outside Tier 2 are proposals. Agent-type applicability is indicative, from the document's implication 11 and §12.1(6).</li>
        <li>Controls badged "Synthesised" come from the document's implications and gap analysis, not from a single published control.</li>
        <li>Inside SCALES, contextual-risk and TRUSTABLE rows, document IDs such as C5 link to the realigned control. The F1–F14 codes in document text keep the numbering of the 14-category version, which is identical to categories 1–14 here.</li>
        <li>MITRE ATLAS identifiers were checked against ATLAS data v5.6.0. The atlas.mitre.org pages are a client-side app, so a few links should be click-checked. OWASP ASI identifiers follow the December 2025 release.</li>
      </ul>
      <h3 id="src-fw">Framework crosswalk catalogue</h3>
      {kinds.map((k) => {
        const list = DOCUMENT.fw.filter((s) => s.kind === k);
        if (!list.length) return null;
        return (
          <div key={k} className="small" style={{ margin: "6px 0" }}>
            <strong>{KIND_LABEL[k]}: </strong>
            {list.map((s) => <a key={s.refId} className="chip fw" href={s.url} target="_blank" rel="noreferrer">{s.label}</a>)}
          </div>
        );
      })}
      <h3 id="src-doc">Principal sources (document §16)</h3>
      <Blocks blocks={DOCUMENT.sources} nav={nav} />
    </div>
  );
}
