export type ScenarioId = "verified-release" | "critical-transitive" | "evidence-gap";
export type EvidenceState = "complete" | "partial" | "missing";
export type CheckStatus = "pass" | "warning" | "fail" | "nodata";
export type GateStatus = "approved" | "review-required" | "blocked" | "evidence-required";
export type ExceptionStatus = "pending" | "approved" | "rejected";
export type Severity = "critical" | "high" | "medium" | "low";

export interface ScenarioDefinition {
  id: ScenarioId;
  label: string;
  description: string;
  impact: string;
}

export interface ArtifactRecord {
  name: string;
  version: string;
  digestAlgorithm: "sha256";
  digest: string;
  repository: string;
  commit: string;
}

export interface ComponentRecord {
  bomRef: string;
  name: string;
  version: string;
  ecosystem: "npm";
  purl: string | null;
  type: "application" | "library";
  scope: "runtime" | "development";
  direct: boolean;
  licenses: string[];
  integrity: "verified" | "mismatch" | "unknown";
}

export interface DependencyEdge {
  from: string;
  to: string;
}

export interface SbomDocument {
  bomFormat: "CycloneDX";
  specVersion: "1.7";
  serialNumber: string;
  generatedAt: string;
  rootComponentRef: string;
  components: ComponentRecord[];
  dependencies: DependencyEdge[];
}

export interface VulnerabilityRecord {
  id: string;
  aliases: string[];
  package: {
    ecosystem: "npm";
    name: string;
  };
  affectedVersions: string[];
  severity: Severity;
  cvss: number | null;
  exploitMaturity: "none-known" | "proof-of-concept" | "active" | "unknown";
  fixedVersion: string | null;
  publishedAt: string;
  summary: string;
  synthetic: true;
}

export interface ProvenanceRecord {
  predicateType: "https://slsa.dev/provenance/v1";
  slsaVersion: "1.2";
  builderId: string;
  buildType: string;
  sourceRepository: string;
  sourceCommit: string;
  subjectDigest: string | null;
  signatureVerified: boolean | null;
  transparencyLogVerified: boolean | null;
  collectedAt: string;
}

export interface PolicyConfig {
  allowedLicenses: string[];
  deniedLicenses: string[];
  requireSbom: true;
  requireProvenance: true;
  requireSignature: true;
  requireTransparencyLog: true;
  blockSeverity: Array<"critical" | "high">;
}

export interface EvidenceSource {
  id: "sbom" | "vulnerabilities" | "provenance" | "policy";
  label: string;
  format: string;
  state: EvidenceState;
  records: number;
  collectedAt: string;
  note: string;
}

export interface ScenarioEvidence {
  scenario: ScenarioDefinition;
  artifact: ArtifactRecord;
  sbom: SbomDocument;
  vulnerabilities: VulnerabilityRecord[];
  provenance: ProvenanceRecord;
  policy: PolicyConfig;
  sources: EvidenceSource[];
}

export interface VulnerabilityMatch {
  id: string;
  vulnerability: VulnerabilityRecord;
  component: ComponentRecord;
  dependencyPath: string[];
  riskScore: number;
  priority: Severity;
  context: string[];
}

export interface CheckResult {
  id: string;
  domain: "Inventory" | "Vulnerabilities" | "Provenance" | "Attestations" | "Licenses" | "Integrity";
  title: string;
  status: CheckStatus;
  score: number | null;
  weight: number;
  assessedWeight: number;
  scopeCount: number;
  resolvedCount: number;
  unresolvedCount: number;
  affectedCount: number;
  summary: string;
  detail: string;
  recommendation: string;
  evidenceSourceIds: EvidenceSource["id"][];
}

export interface ExceptionDecision {
  id: string;
  findingId: string;
  decision: Exclude<ExceptionStatus, "pending">;
  reviewer: string;
  justification: string;
  expiresAt: string;
  decidedAt: string;
  releasePerformed: false;
}

export interface Finding {
  id: string;
  checkId: string;
  severity: Severity;
  title: string;
  evidence: string;
  policyRule: string;
  proposedResponse: string;
  exceptionEligible: boolean;
  executionMode: "simulation-only";
  exceptionStatus: ExceptionStatus;
  decision?: ExceptionDecision;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  type: "evidence" | "evaluation" | "gate" | "decision" | "safety";
  actor: string;
  message: string;
  metadata: Record<string, string | number | boolean>;
}

export interface PostureSnapshot {
  generatedAt: string;
  mode: "local-simulation";
  activeScenario: ScenarioDefinition;
  artifact: ArtifactRecord;
  gate: {
    status: GateStatus;
    reason: string;
    releasePerformed: false;
  };
  summary: {
    postureScore: number | null;
    totalComponents: number;
    runtimeComponents: number;
    directComponents: number;
    vulnerabilityMatches: number;
    criticalMatches: number;
    highMatches: number;
    noDataChecks: number;
    openFindings: number;
  };
  checks: CheckResult[];
  matches: VulnerabilityMatch[];
  components: ComponentRecord[];
  dependencyEdges: DependencyEdge[];
  provenance: ProvenanceRecord;
  evidenceSources: EvidenceSource[];
  findings: Finding[];
  auditTrail: AuditEvent[];
  standards: {
    cyclonedx: "1.7";
    slsa: "1.2";
    vulnerabilityFormat: "OSV-shaped synthetic records";
  };
  safetyNotice: string;
}
