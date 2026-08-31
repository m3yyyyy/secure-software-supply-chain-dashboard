import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DecisionStore } from "../src/decision-store.js";
import { generatePostureSnapshot } from "../src/evaluator.js";

describe("software supply chain evaluator", () => {
  it("approves a fully verified release fixture", () => {
    const snapshot = generatePostureSnapshot("verified-release");
    assert.equal(snapshot.gate.status, "approved");
    assert.equal(snapshot.summary.postureScore, 100);
    assert.equal(snapshot.summary.vulnerabilityMatches, 0);
    assert.equal(snapshot.summary.noDataChecks, 0);
  });

  it("finds a critical transitive runtime dependency path", () => {
    const snapshot = generatePostureSnapshot("critical-transitive");
    const match = snapshot.matches.find((item) => item.component.name === "archive-kit");
    assert.ok(match);
    assert.equal(match.component.direct, false);
    assert.equal(match.component.scope, "runtime");
    assert.deepEqual(match.dependencyPath, ["app:checkout-api", "pkg:aurora-router", "pkg:query-stitch", "pkg:archive-kit"]);
    assert.equal(match.riskScore, 100);
  });

  it("blocks confirmed vulnerability, provenance, license, and integrity failures", () => {
    const snapshot = generatePostureSnapshot("critical-transitive");
    assert.equal(snapshot.gate.status, "blocked");
    assert.equal(snapshot.summary.criticalMatches, 1);
    assert.equal(snapshot.summary.highMatches, 1);
    assert.equal(snapshot.checks.find((check) => check.id === "SUPPLY-PROV-001")?.status, "fail");
    assert.equal(snapshot.checks.find((check) => check.id === "SUPPLY-LICENSE-001")?.status, "fail");
    assert.equal(snapshot.checks.find((check) => check.id === "SUPPLY-INTEGRITY-001")?.status, "fail");
  });

  it("fails closed when required evidence is incomplete", () => {
    const snapshot = generatePostureSnapshot("evidence-gap");
    assert.equal(snapshot.gate.status, "evidence-required");
    assert.equal(snapshot.summary.postureScore, null);
    assert.equal(snapshot.summary.noDataChecks, 6);
    for (const check of snapshot.checks) {
      assert.equal(check.status, "nodata");
      assert.equal(check.score, null);
      assert.equal(check.assessedWeight, 0);
    }
  });

  it("keeps all component scope while reporting unresolved evidence", () => {
    const snapshot = generatePostureSnapshot("evidence-gap");
    const inventory = snapshot.checks.find((check) => check.id === "SUPPLY-SBOM-001");
    assert.equal(inventory?.scopeCount, 8);
    assert.equal(inventory?.resolvedCount, 7);
    assert.equal(inventory?.unresolvedCount, 1);
  });

  it("records an exception without changing the release gate", () => {
    const store = new DecisionStore();
    const before = generatePostureSnapshot("critical-transitive", store);
    const finding = before.findings.find((item) => item.exceptionEligible)!;
    store.record({
      scenario: "critical-transitive",
      findingId: finding.id,
      decision: "approved",
      reviewer: "Security reviewer",
      justification: "Compensating control documented for a short review window.",
      expiresAt: "2026-09-15"
    });
    const after = generatePostureSnapshot("critical-transitive", store);
    assert.equal(after.findings.find((item) => item.id === finding.id)?.exceptionStatus, "approved");
    assert.equal(after.gate.status, "blocked");
    assert.equal(after.gate.releasePerformed, false);
  });

  it("labels every vulnerability fixture as synthetic", () => {
    const snapshot = generatePostureSnapshot("critical-transitive");
    assert.ok(snapshot.matches.every((match) => match.vulnerability.synthetic));
    assert.ok(snapshot.matches.every((match) => match.vulnerability.id.startsWith("x_DEMO-")));
  });
});
