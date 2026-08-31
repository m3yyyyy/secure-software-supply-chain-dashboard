import type {
  ArtifactRecord,
  ComponentRecord,
  DependencyEdge,
  EvidenceSource,
  PolicyConfig,
  ProvenanceRecord,
  ScenarioDefinition,
  ScenarioEvidence,
  ScenarioId,
  VulnerabilityRecord
} from "./types.js";

export const scenarioList: ScenarioDefinition[] = [
  {
    id: "verified-release",
    label: "Verified release",
    description: "Complete inventory, clean vulnerability results, and verified build provenance.",
    impact: "Release evidence satisfies policy"
  },
  {
    id: "critical-transitive",
    label: "Transitive compromise",
    description: "A deeply transitive runtime component carries an actively exploited critical advisory.",
    impact: "Release gate is blocked"
  },
  {
    id: "evidence-gap",
    label: "Evidence unavailable",
    description: "The SBOM is partial and vulnerability and provenance verification are unavailable.",
    impact: "Unknown states fail closed"
  }
];

export const isScenarioId = (value: string): value is ScenarioId => scenarioList.some((scenario) => scenario.id === value);

const artifact: ArtifactRecord = {
  name: "northstar-checkout-api",
  version: "3.4.0",
  digestAlgorithm: "sha256",
  digest: "b6a8f7842a93c61f0da8917da91f2bc43b40a3f15c0fb3d2eb1f7d7c62aa419e",
  repository: "https://github.com/northstar-labs/checkout-api",
  commit: "7f43ad2190b759f9c4b87ba8a9124f64631cc0ad"
};

const baseComponents: ComponentRecord[] = [
  {
    bomRef: "app:checkout-api",
    name: "northstar-checkout-api",
    version: "3.4.0",
    ecosystem: "npm",
    purl: "pkg:npm/@northstar/checkout-api@3.4.0",
    type: "application",
    scope: "runtime",
    direct: true,
    licenses: ["Apache-2.0"],
    integrity: "verified"
  },
  {
    bomRef: "pkg:aurora-router",
    name: "aurora-router",
    version: "6.2.0",
    ecosystem: "npm",
    purl: "pkg:npm/aurora-router@6.2.0",
    type: "library",
    scope: "runtime",
    direct: true,
    licenses: ["MIT"],
    integrity: "verified"
  },
  {
    bomRef: "pkg:token-forge",
    name: "token-forge",
    version: "4.8.1",
    ecosystem: "npm",
    purl: "pkg:npm/token-forge@4.8.1",
    type: "library",
    scope: "runtime",
    direct: true,
    licenses: ["Apache-2.0"],
    integrity: "verified"
  },
  {
    bomRef: "pkg:log-signal",
    name: "log-signal",
    version: "2.8.1",
    ecosystem: "npm",
    purl: "pkg:npm/log-signal@2.8.1",
    type: "library",
    scope: "runtime",
    direct: true,
    licenses: ["BSD-3-Clause"],
    integrity: "verified"
  },
  {
    bomRef: "pkg:config-lens",
    name: "config-lens",
    version: "5.1.2",
    ecosystem: "npm",
    purl: "pkg:npm/config-lens@5.1.2",
    type: "library",
    scope: "development",
    direct: true,
    licenses: ["MIT"],
    integrity: "verified"
  },
  {
    bomRef: "pkg:query-stitch",
    name: "query-stitch",
    version: "3.0.4",
    ecosystem: "npm",
    purl: "pkg:npm/query-stitch@3.0.4",
    type: "library",
    scope: "runtime",
    direct: false,
    licenses: ["ISC"],
    integrity: "verified"
  },
  {
    bomRef: "pkg:archive-kit",
    name: "archive-kit",
    version: "1.4.0",
    ecosystem: "npm",
    purl: "pkg:npm/archive-kit@1.4.0",
    type: "library",
    scope: "runtime",
    direct: false,
    licenses: ["MIT"],
    integrity: "verified"
  },
  {
    bomRef: "pkg:test-harness",
    name: "test-harness",
    version: "8.3.0",
    ecosystem: "npm",
    purl: "pkg:npm/test-harness@8.3.0",
    type: "library",
    scope: "development",
    direct: false,
    licenses: ["MIT"],
    integrity: "verified"
  }
];

const dependencyEdges: DependencyEdge[] = [
  { from: "app:checkout-api", to: "pkg:aurora-router" },
  { from: "app:checkout-api", to: "pkg:token-forge" },
  { from: "app:checkout-api", to: "pkg:log-signal" },
  { from: "app:checkout-api", to: "pkg:config-lens" },
  { from: "pkg:aurora-router", to: "pkg:query-stitch" },
  { from: "pkg:query-stitch", to: "pkg:archive-kit" },
  { from: "pkg:config-lens", to: "pkg:test-harness" }
];

const policy: PolicyConfig = {
  allowedLicenses: ["Apache-2.0", "BSD-3-Clause", "ISC", "MIT"],
  deniedLicenses: ["GPL-3.0-only", "AGPL-3.0-only"],
  requireSbom: true,
  requireProvenance: true,
  requireSignature: true,
  requireTransparencyLog: true,
  blockSeverity: ["critical", "high"]
};

const healthyProvenance: ProvenanceRecord = {
  predicateType: "https://slsa.dev/provenance/v1",
  slsaVersion: "1.2",
  builderId: "https://github.com/actions/runner/github-hosted",
  buildType: "https://github.com/actions/buildtypes/workflow/v1",
  sourceRepository: artifact.repository,
  sourceCommit: artifact.commit,
  subjectDigest: artifact.digest,
  signatureVerified: true,
  transparencyLogVerified: true,
  collectedAt: "2026-08-31T11:30:00Z"
};

const sources = (states: Partial<Record<EvidenceSource["id"], EvidenceSource["state"]>> = {}): EvidenceSource[] => [
  {
    id: "sbom",
    label: "CycloneDX SBOM",
    format: "CycloneDX JSON 1.7",
    state: states.sbom ?? "complete",
    records: baseComponents.length,
    collectedAt: "2026-08-31T11:30:00Z",
    note: "Component, license, integrity, and dependency-relationship inventory."
  },
  {
    id: "vulnerabilities",
    label: "Vulnerability intelligence",
    format: "OSV-shaped local fixture",
    state: states.vulnerabilities ?? "complete",
    records: states.vulnerabilities === "missing" ? 0 : 2,
    collectedAt: "2026-08-31T11:31:00Z",
    note: "Synthetic advisories matched by ecosystem, package, and exact fixture version."
  },
  {
    id: "provenance",
    label: "Build provenance",
    format: "SLSA provenance v1",
    state: states.provenance ?? "complete",
    records: states.provenance === "missing" ? 0 : 1,
    collectedAt: "2026-08-31T11:32:00Z",
    note: "Builder, source, subject digest, signature, and transparency-log evidence."
  },
  {
    id: "policy",
    label: "Release policy",
    format: "Local policy-as-code",
    state: states.policy ?? "complete",
    records: 6,
    collectedAt: "2026-08-31T11:29:00Z",
    note: "Severity, inventory, provenance, attestation, integrity, and license rules."
  }
];

const criticalAdvisories: VulnerabilityRecord[] = [
  {
    id: "x_DEMO-2026-001",
    aliases: ["x_DEMO-CVE-2026-41001"],
    package: { ecosystem: "npm", name: "archive-kit" },
    affectedVersions: ["1.4.0", "1.4.1", "1.4.2"],
    severity: "critical",
    cvss: 9.8,
    exploitMaturity: "active",
    fixedVersion: "1.4.3",
    publishedAt: "2026-08-24T06:30:00Z",
    summary: "Synthetic path traversal in crafted archive extraction.",
    synthetic: true
  },
  {
    id: "x_DEMO-2026-002",
    aliases: ["x_DEMO-CVE-2026-41002"],
    package: { ecosystem: "npm", name: "token-forge" },
    affectedVersions: ["4.8.0", "4.8.1"],
    severity: "high",
    cvss: 8.1,
    exploitMaturity: "proof-of-concept",
    fixedVersion: "4.8.2",
    publishedAt: "2026-08-27T09:10:00Z",
    summary: "Synthetic signature-validation bypass under a non-default algorithm mode.",
    synthetic: true
  }
];

function cloneComponents() {
  return baseComponents.map((component) => ({ ...component, licenses: [...component.licenses] }));
}

export function getScenarioEvidence(id: ScenarioId): ScenarioEvidence {
  const scenario = scenarioList.find((item) => item.id === id)!;
  const components = cloneComponents();

  if (id === "critical-transitive") {
    const archive = components.find((component) => component.name === "archive-kit")!;
    archive.integrity = "mismatch";
    const query = components.find((component) => component.name === "query-stitch")!;
    query.licenses = ["GPL-3.0-only"];
    return {
      scenario,
      artifact: { ...artifact },
      sbom: {
        bomFormat: "CycloneDX",
        specVersion: "1.7",
        serialNumber: "urn:uuid:5c86a264-a91d-4a32-8d8e-52d56e8d9c21",
        generatedAt: "2026-08-31T11:30:00Z",
        rootComponentRef: "app:checkout-api",
        components,
        dependencies: dependencyEdges.map((edge) => ({ ...edge }))
      },
      vulnerabilities: criticalAdvisories.map((advisory) => ({ ...advisory, aliases: [...advisory.aliases], affectedVersions: [...advisory.affectedVersions], package: { ...advisory.package } })),
      provenance: { ...healthyProvenance, subjectDigest: "8fb9c0f30d4bf0ed879c550f6eaa3f2428ef03a7ff147cd91a312e784b6da550" },
      policy: { ...policy, allowedLicenses: [...policy.allowedLicenses], deniedLicenses: [...policy.deniedLicenses], blockSeverity: [...policy.blockSeverity] },
      sources: sources()
    };
  }

  if (id === "evidence-gap") {
    const archive = components.find((component) => component.name === "archive-kit")!;
    archive.purl = null;
    archive.integrity = "unknown";
    archive.licenses = [];
    return {
      scenario,
      artifact: { ...artifact },
      sbom: {
        bomFormat: "CycloneDX",
        specVersion: "1.7",
        serialNumber: "urn:uuid:1222fe4e-c85f-46e8-86fd-ec9607b71e80",
        generatedAt: "2026-08-31T11:30:00Z",
        rootComponentRef: "app:checkout-api",
        components,
        dependencies: dependencyEdges.filter((edge) => edge.to !== "pkg:archive-kit").map((edge) => ({ ...edge }))
      },
      vulnerabilities: [],
      provenance: { ...healthyProvenance, subjectDigest: null, signatureVerified: null, transparencyLogVerified: null },
      policy: { ...policy, allowedLicenses: [...policy.allowedLicenses], deniedLicenses: [...policy.deniedLicenses], blockSeverity: [...policy.blockSeverity] },
      sources: sources({ sbom: "partial", vulnerabilities: "missing", provenance: "partial" })
    };
  }

  return {
    scenario,
    artifact: { ...artifact },
    sbom: {
      bomFormat: "CycloneDX",
      specVersion: "1.7",
      serialNumber: "urn:uuid:c17af876-a2f1-407d-a795-d919244d531c",
      generatedAt: "2026-08-31T11:30:00Z",
      rootComponentRef: "app:checkout-api",
      components,
      dependencies: dependencyEdges.map((edge) => ({ ...edge }))
    },
    vulnerabilities: [],
    provenance: { ...healthyProvenance },
    policy: { ...policy, allowedLicenses: [...policy.allowedLicenses], deniedLicenses: [...policy.deniedLicenses], blockSeverity: [...policy.blockSeverity] },
    sources: sources()
  };
}
