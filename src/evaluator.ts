import crypto from "node:crypto";
import { DecisionStore } from "./decision-store.js";
import { getScenarioEvidence } from "./scenarios.js";
import type {
  AuditEvent,
  CheckResult,
  CheckStatus,
  EvidenceSource,
  Finding,
  GateStatus,
  PostureSnapshot,
  ScenarioEvidence,
  ScenarioId,
  Severity,
  VulnerabilityMatch
} from "./types.js";

const severityBase: Record<Severity, number> = { critical: 85, high: 65, medium: 40, low: 20 };

function dependencyPath(evidence: ScenarioEvidence, targetRef: string) {
  const queue: string[][] = [[evidence.sbom.rootComponentRef]];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1];
    if (current === targetRef) return path;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const edge of evidence.sbom.dependencies) {
      if (edge.from === current) queue.push([...path, edge.to]);
    }
  }
  return [];
}

function matchVulnerabilities(evidence: ScenarioEvidence): VulnerabilityMatch[] {
  const matches: VulnerabilityMatch[] = [];
  for (const advisory of evidence.vulnerabilities) {
    for (const component of evidence.sbom.components) {
      if (
        advisory.package.ecosystem !== component.ecosystem ||
        advisory.package.name !== component.name ||
        !advisory.affectedVersions.includes(component.version)
      ) continue;

      const context: string[] = [];
      let riskScore = severityBase[advisory.severity];
      if (advisory.exploitMaturity === "active") {
        context.push("active exploitation fixture");
        riskScore += 10;
      } else if (advisory.exploitMaturity === "proof-of-concept") {
        context.push("proof of concept fixture");
        riskScore += 5;
      }
      if (component.scope === "runtime") {
        context.push("runtime dependency");
        riskScore += 5;
      }
      if (component.direct) {
        context.push("direct dependency");
        riskScore += 5;
      } else {
        context.push("transitive dependency");
      }
      if (advisory.fixedVersion) context.push(`fix available: ${advisory.fixedVersion}`);

      matches.push({
        id: `${advisory.id}:${component.bomRef}`,
        vulnerability: advisory,
        component,
        dependencyPath: dependencyPath(evidence, component.bomRef),
        riskScore: Math.min(100, riskScore),
        priority: advisory.severity,
        context
      });
    }
  }
  return matches.sort((left, right) => right.riskScore - left.riskScore);
}

interface MakeCheckInput {
  id: string;
  domain: CheckResult["domain"];
  title: string;
  weight: number;
  status: Exclude<CheckStatus, "nodata">;
  scopeCount: number;
  resolvedCount: number;
  affectedCount: number;
  summary: string;
  detail: string;
  recommendation: string;
  sourceIds: EvidenceSource["id"][];
  evidence: ScenarioEvidence;
  forceNoData?: boolean;
}

function makeCheck(input: MakeCheckInput): CheckResult {
  const unresolvedCount = Math.max(0, input.scopeCount - input.resolvedCount);
  const unavailable = input.forceNoData || unresolvedCount > 0 || input.sourceIds.some((id) => input.evidence.sources.find((source) => source.id === id)?.state !== "complete");
  const status: CheckStatus = unavailable ? "nodata" : input.status;
  const score = status === "nodata" ? null : status === "pass" ? 100 : status === "warning" ? 50 : 0;
  return {
    id: input.id,
    domain: input.domain,
    title: input.title,
    status,
    score,
    weight: input.weight,
    assessedWeight: status === "nodata" ? 0 : input.weight,
    scopeCount: input.scopeCount,
    resolvedCount: input.resolvedCount,
    unresolvedCount,
    affectedCount: input.affectedCount,
    summary: status === "nodata" ? "Required evidence is incomplete; this control is not scored." : input.summary,
    detail: input.detail,
    recommendation: input.recommendation,
    evidenceSourceIds: input.sourceIds
  };
}

function evaluateChecks(evidence: ScenarioEvidence, matches: VulnerabilityMatch[]) {
  const components = evidence.sbom.components;
  const inventoryUnresolved = components.filter((component) => !component.purl).length;
  const denied = components.filter((component) => component.licenses.some((license) => evidence.policy.deniedLicenses.includes(license)));
  const licenseUnresolved = components.filter((component) => component.licenses.length === 0).length;
  const mismatches = components.filter((component) => component.integrity === "mismatch");
  const integrityUnresolved = components.filter((component) => component.integrity === "unknown").length;
  const blockingMatches = matches.filter((match) => evidence.policy.blockSeverity.includes(match.vulnerability.severity as "critical" | "high"));
  const fixableMatches = matches.filter((match) => match.vulnerability.fixedVersion !== null);
  const digestResolved = evidence.provenance.subjectDigest === null ? 0 : 1;
  const digestMatches = evidence.provenance.subjectDigest === evidence.artifact.digest;
  const attestationResolved = evidence.provenance.signatureVerified !== null && evidence.provenance.transparencyLogVerified !== null ? 2 : 0;
  const attestationFailures = [evidence.provenance.signatureVerified, evidence.provenance.transparencyLogVerified].filter((value) => value === false).length;

  return [
    makeCheck({
      id: "SUPPLY-SBOM-001", domain: "Inventory", title: "SBOM component completeness", weight: 15,
      status: inventoryUnresolved > 0 ? "warning" : "pass", scopeCount: components.length, resolvedCount: components.length - inventoryUnresolved,
      affectedCount: inventoryUnresolved, summary: inventoryUnresolved ? "Some components lack a canonical Package URL." : "Every component has a canonical Package URL.",
      detail: `CycloneDX ${evidence.sbom.specVersion} inventory contains ${components.length} components and ${evidence.sbom.dependencies.length} dependency relationships.`,
      recommendation: "Regenerate the SBOM from the locked dependency graph and validate it against the CycloneDX schema.", sourceIds: ["sbom"], evidence
    }),
    makeCheck({
      id: "SUPPLY-VULN-001", domain: "Vulnerabilities", title: "Blocking vulnerability exposure", weight: 25,
      status: blockingMatches.length > 0 ? "fail" : matches.length > 0 ? "warning" : "pass", scopeCount: components.length,
      resolvedCount: components.length, affectedCount: blockingMatches.length,
      summary: blockingMatches.length ? `${blockingMatches.length} component matches release-blocking severity policy.` : "No release-blocking vulnerability match was identified.",
      detail: "Local OSV-shaped advisories are matched by ecosystem, package name, and exact synthetic fixture version.",
      recommendation: "Upgrade the matched component, rebuild the artifact, regenerate the SBOM, and repeat verification.", sourceIds: ["sbom", "vulnerabilities", "policy"], evidence
    }),
    makeCheck({
      id: "SUPPLY-PROV-001", domain: "Provenance", title: "Artifact provenance binding", weight: 20,
      status: digestMatches ? "pass" : "fail", scopeCount: 1, resolvedCount: digestResolved, affectedCount: digestResolved && !digestMatches ? 1 : 0,
      summary: digestMatches ? "The provenance subject digest matches the release artifact." : "The provenance subject digest does not match the release artifact.",
      detail: "The verifier compares the declared SLSA provenance subject digest with the release artifact SHA-256 digest.",
      recommendation: "Stop promotion and regenerate provenance from the trusted build for this exact artifact digest.", sourceIds: ["provenance", "policy"], evidence
    }),
    makeCheck({
      id: "SUPPLY-ATTEST-001", domain: "Attestations", title: "Signature and transparency verification", weight: 15,
      status: attestationFailures > 0 ? "fail" : "pass", scopeCount: 2, resolvedCount: attestationResolved, affectedCount: attestationFailures,
      summary: attestationFailures ? "One or more attestation verification requirements failed." : "Signature and transparency-log evidence are verified.",
      detail: "Signature and transparency-log outcomes are evaluated independently; missing outcomes remain unknown.",
      recommendation: "Verify the attestation with a trusted identity and transparency log before release.", sourceIds: ["provenance", "policy"], evidence
    }),
    makeCheck({
      id: "SUPPLY-LICENSE-001", domain: "Licenses", title: "Dependency license policy", weight: 10,
      status: denied.length > 0 ? "fail" : "pass", scopeCount: components.length, resolvedCount: components.length - licenseUnresolved, affectedCount: denied.length,
      summary: denied.length ? `${denied.length} component violates the local license policy fixture.` : "All declared component licenses satisfy the local policy fixture.",
      detail: "This demo reports policy matches only and does not provide legal advice or determine license compatibility.",
      recommendation: "Request legal review or replace the dependency before promotion.", sourceIds: ["sbom", "policy"], evidence
    }),
    makeCheck({
      id: "SUPPLY-INTEGRITY-001", domain: "Integrity", title: "Component integrity evidence", weight: 15,
      status: mismatches.length > 0 ? "fail" : "pass", scopeCount: components.length, resolvedCount: components.length - integrityUnresolved, affectedCount: mismatches.length,
      summary: mismatches.length ? `${mismatches.length} component integrity result does not match the lock evidence.` : "All component integrity results match the lock evidence.",
      detail: "Integrity values are simulated local verification results; the app does not download or execute packages.",
      recommendation: "Quarantine the build and reproduce it from the trusted lockfile and registry mirror.", sourceIds: ["sbom", "policy"], evidence
    })
  ];
}

function buildFindings(evidence: ScenarioEvidence, checks: CheckResult[], matches: VulnerabilityMatch[], store: DecisionStore): Finding[] {
  const findings: Omit<Finding, "exceptionStatus" | "decision">[] = [];
  for (const match of matches) {
    findings.push({
      id: `finding-${match.vulnerability.id.toLowerCase()}-${match.component.name}`,
      checkId: "SUPPLY-VULN-001",
      severity: match.vulnerability.severity,
      title: `${match.vulnerability.id} affects ${match.component.name}@${match.component.version}`,
      evidence: `${match.dependencyPath.join(" → ")} · risk ${match.riskScore}/100 · ${match.context.join(" · ")}`,
      policyRule: `Block ${evidence.policy.blockSeverity.join(" and ")} vulnerability matches`,
      proposedResponse: match.vulnerability.fixedVersion ? `Upgrade to ${match.component.name}@${match.vulnerability.fixedVersion}, rebuild, and re-scan.` : "Remove or isolate the dependency and request security review.",
      exceptionEligible: true,
      executionMode: "simulation-only"
    });
  }

  const provenanceCheck = checks.find((check) => check.id === "SUPPLY-PROV-001")!;
  if (provenanceCheck.status === "fail") findings.push({
    id: "finding-provenance-digest-mismatch", checkId: provenanceCheck.id, severity: "critical", title: "Provenance does not bind to the artifact",
    evidence: `Artifact ${evidence.artifact.digest.slice(0, 16)}… differs from provenance ${evidence.provenance.subjectDigest?.slice(0, 16) ?? "missing"}…`,
    policyRule: "Require provenance subject digest to equal artifact digest", proposedResponse: "Rebuild with the trusted workflow and issue provenance for the exact artifact.",
    exceptionEligible: false, executionMode: "simulation-only"
  });

  const deniedComponents = evidence.sbom.components.filter((component) => component.licenses.some((license) => evidence.policy.deniedLicenses.includes(license)));
  for (const component of deniedComponents) findings.push({
    id: `finding-license-${component.name}`, checkId: "SUPPLY-LICENSE-001", severity: "high", title: `License policy match for ${component.name}`,
    evidence: `${component.name}@${component.version} declares ${component.licenses.join(", ")}.`, policyRule: "Deny configured restricted-license identifiers",
    proposedResponse: "Replace the component or obtain documented legal approval.", exceptionEligible: true, executionMode: "simulation-only"
  });

  for (const component of evidence.sbom.components.filter((item) => item.integrity === "mismatch")) findings.push({
    id: `finding-integrity-${component.name}`, checkId: "SUPPLY-INTEGRITY-001", severity: "critical", title: `Integrity mismatch for ${component.name}`,
    evidence: `${component.name}@${component.version} does not match the simulated lock integrity evidence.`, policyRule: "Require verified component integrity",
    proposedResponse: "Quarantine the artifact and rebuild from the trusted registry mirror.", exceptionEligible: false, executionMode: "simulation-only"
  });

  for (const source of evidence.sources.filter((item) => item.state !== "complete")) findings.push({
    id: `finding-evidence-${source.id}`, checkId: checks.find((check) => check.evidenceSourceIds.includes(source.id))?.id ?? "SUPPLY-SBOM-001",
    severity: source.state === "missing" ? "high" : "medium", title: `${source.label} evidence is ${source.state}`,
    evidence: source.note, policyRule: "Unknown release evidence must fail closed", proposedResponse: "Restore collection and repeat the complete evaluation.",
    exceptionEligible: false, executionMode: "simulation-only"
  });

  return findings.map((finding) => {
    const decision = store.get(evidence.scenario.id, finding.id);
    return { ...finding, exceptionStatus: decision?.decision ?? "pending", decision };
  });
}

function gateResult(checks: CheckResult[], findings: Finding[]): { status: GateStatus; reason: string; releasePerformed: false } {
  const knownBlocker = findings.some(
    (finding) => ["critical", "high"].includes(finding.severity) && !finding.id.startsWith("finding-evidence-")
  );
  if (knownBlocker) return { status: "blocked", reason: "Confirmed policy-blocking evidence requires remediation.", releasePerformed: false };
  if (checks.some((check) => check.status === "nodata")) return { status: "evidence-required", reason: "Required evidence is incomplete; release remains closed.", releasePerformed: false };
  if (checks.some((check) => check.status === "warning")) return { status: "review-required", reason: "Non-blocking findings require a human review.", releasePerformed: false };
  return { status: "approved", reason: "All simulated release policy checks passed.", releasePerformed: false };
}

export function generatePostureSnapshot(scenarioId: ScenarioId, store = new DecisionStore()): PostureSnapshot {
  const evidence = getScenarioEvidence(scenarioId);
  const matches = matchVulnerabilities(evidence);
  const checks = evaluateChecks(evidence, matches);
  const findings = buildFindings(evidence, checks, matches, store);
  const assessedWeight = checks.reduce((sum, check) => sum + check.assessedWeight, 0);
  const weightedScore = checks.reduce((sum, check) => sum + (check.score ?? 0) * check.assessedWeight, 0);
  const postureScore = assessedWeight === 0 ? null : Math.round(weightedScore / assessedWeight);
  const gate = gateResult(checks, findings);
  const now = Date.now();
  const decisions = store.list(scenarioId);
  const decisionEvents: AuditEvent[] = decisions.map((decision) => ({
      id: decision.id, timestamp: decision.decidedAt, type: "decision" as const, actor: decision.reviewer,
      message: `${decision.decision === "approved" ? "Approved" : "Rejected"} the simulated exception for ${decision.findingId}. No release was performed.`,
      metadata: { findingId: decision.findingId, releasePerformed: false, expiresAt: decision.expiresAt }
    }));
  const auditTrail: AuditEvent[] = [
    ...decisionEvents,
    { id: crypto.randomUUID(), timestamp: new Date(now - 4_000).toISOString(), type: "gate" as const, actor: "policy-engine", message: `Release gate evaluated as ${gate.status}.`, metadata: { status: gate.status, releasePerformed: false } },
    { id: crypto.randomUUID(), timestamp: new Date(now - 11_000).toISOString(), type: "evaluation" as const, actor: "risk-engine", message: `Evaluated ${checks.length} controls across ${evidence.sbom.components.length} components.`, metadata: { checks: checks.length, matches: matches.length } },
    { id: crypto.randomUUID(), timestamp: new Date(now - 18_000).toISOString(), type: "evidence" as const, actor: "local-collector", message: `Loaded ${evidence.sources.length} local evidence sources.`, metadata: { sources: evidence.sources.length, synthetic: true } },
    { id: crypto.randomUUID(), timestamp: new Date(now - 25_000).toISOString(), type: "safety" as const, actor: "execution-boundary", message: "Confirmed read-only simulation mode. No package download, release, or deployment route is available.", metadata: { readOnly: true } }
  ].sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp));

  return {
    generatedAt: new Date().toISOString(),
    mode: "local-simulation",
    activeScenario: evidence.scenario,
    artifact: evidence.artifact,
    gate,
    summary: {
      postureScore,
      totalComponents: evidence.sbom.components.length,
      runtimeComponents: evidence.sbom.components.filter((component) => component.scope === "runtime").length,
      directComponents: evidence.sbom.components.filter((component) => component.direct).length,
      vulnerabilityMatches: matches.length,
      criticalMatches: matches.filter((match) => match.vulnerability.severity === "critical").length,
      highMatches: matches.filter((match) => match.vulnerability.severity === "high").length,
      noDataChecks: checks.filter((check) => check.status === "nodata").length,
      openFindings: findings.filter((finding) => finding.exceptionStatus === "pending").length
    },
    checks,
    matches,
    components: evidence.sbom.components,
    dependencyEdges: evidence.sbom.dependencies,
    provenance: evidence.provenance,
    evidenceSources: evidence.sources,
    findings,
    auditTrail,
    standards: { cyclonedx: "1.7", slsa: "1.2", vulnerabilityFormat: "OSV-shaped synthetic records" },
    safetyNotice: "Local simulation only. No package is downloaded or executed, and no release or deployment can be performed."
  };
}
