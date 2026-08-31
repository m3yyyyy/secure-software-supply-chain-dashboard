import assert from "node:assert/strict";
import type { Server } from "node:http";
import { describe, it } from "node:test";
import { createApp } from "../src/app.js";

async function withServer(run: (baseUrl: string) => Promise<void>) {
  const server = await new Promise<Server>((resolve) => {
    const instance = createApp().listen(0, "127.0.0.1", () => resolve(instance));
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server did not expose a TCP port.");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

const futureDate = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

describe("software supply chain API", () => {
  it("reports a read-only local health state", () => withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json() as { status: string; writeAccess: boolean; releaseCapability: boolean };
    assert.equal(response.status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.writeAccess, false);
    assert.equal(body.releaseCapability, false);
  }));

  it("returns structured posture and CycloneDX-shaped SBOM output", () => withServer(async (baseUrl) => {
    const [postureResponse, sbomResponse] = await Promise.all([
      fetch(`${baseUrl}/api/posture?scenario=critical-transitive`),
      fetch(`${baseUrl}/api/sbom?scenario=critical-transitive`)
    ]);
    const posture = await postureResponse.json() as { gate: { status: string }; matches: unknown[] };
    const sbom = await sbomResponse.json() as { bomFormat: string; specVersion: string; components: unknown[] };
    assert.equal(posture.gate.status, "blocked");
    assert.equal(posture.matches.length, 2);
    assert.equal(sbom.bomFormat, "CycloneDX");
    assert.equal(sbom.specVersion, "1.7");
    assert.equal(sbom.components.length, 8);
  }));

  it("fails closed for an unknown scenario", () => withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/posture?scenario=production`);
    assert.equal(response.status, 400);
  }));

  it("records a time-bound human exception without releasing", () => withServer(async (baseUrl) => {
    const posture = await (await fetch(`${baseUrl}/api/posture?scenario=critical-transitive`)).json() as { findings: Array<{ id: string; exceptionEligible: boolean }> };
    const finding = posture.findings.find((item) => item.exceptionEligible)!;
    const response = await fetch(`${baseUrl}/api/exceptions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario: "critical-transitive", findingId: finding.id, decision: "approved", reviewer: "Release security", justification: "Compensating control and owner documented for the review window.", expiresAt: futureDate(30) })
    });
    const body = await response.json() as { decision: { releasePerformed: boolean } };
    assert.equal(response.status, 201);
    assert.equal(body.decision.releasePerformed, false);
  }));

  it("refuses to waive provenance and integrity failures", () => withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/exceptions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario: "critical-transitive", findingId: "finding-provenance-digest-mismatch", decision: "approved", reviewer: "Release security", justification: "Attempted exception should remain prohibited by policy.", expiresAt: futureDate(30) })
    });
    assert.equal(response.status, 409);
  }));

  it("rejects exceptions beyond the 90-day boundary", () => withServer(async (baseUrl) => {
    const posture = await (await fetch(`${baseUrl}/api/posture?scenario=critical-transitive`)).json() as { findings: Array<{ id: string; exceptionEligible: boolean }> };
    const finding = posture.findings.find((item) => item.exceptionEligible)!;
    const response = await fetch(`${baseUrl}/api/exceptions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario: "critical-transitive", findingId: finding.id, decision: "approved", reviewer: "Release security", justification: "This request intentionally exceeds the allowed review window.", expiresAt: futureDate(120) })
    });
    assert.equal(response.status, 400);
  }));

  it("does not expose release or deployment routes", () => withServer(async (baseUrl) => {
    const [releaseResponse, deployResponse] = await Promise.all([
      fetch(`${baseUrl}/release`, { method: "POST" }),
      fetch(`${baseUrl}/deploy`, { method: "POST" })
    ]);
    assert.equal(releaseResponse.status, 404);
    assert.equal(deployResponse.status, 404);
  }));
});
