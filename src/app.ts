import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { z } from "zod";
import { DecisionStore } from "./decision-store.js";
import { generatePostureSnapshot } from "./evaluator.js";
import { getScenarioEvidence, isScenarioId, scenarioList } from "./scenarios.js";
import type { ScenarioId } from "./types.js";

const scenarioQuery = z.object({ scenario: z.string().optional() });
const exceptionSchema = z.object({
  scenario: z.string(),
  findingId: z.string().min(1).max(160),
  decision: z.enum(["approved", "rejected"]),
  reviewer: z.string().trim().min(2).max(80),
  justification: z.string().trim().min(12).max(600),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
});

const requestLog: RequestHandler = (request, response, next) => {
  const requestId = request.header("x-request-id") ?? crypto.randomUUID();
  const startedAt = performance.now();
  response.setHeader("X-Request-Id", requestId);
  response.once("finish", () => {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: response.statusCode >= 500 ? "error" : response.statusCode >= 400 ? "warn" : "info",
      message: "request.completed", requestId, method: request.method, route: request.path,
      statusCode: response.statusCode, durationMs: Math.round(performance.now() - startedAt)
    }));
  });
  next();
};

function readScenario(value: unknown): ScenarioId | null {
  const parsed = scenarioQuery.safeParse(value);
  if (!parsed.success) return null;
  const scenario = parsed.data.scenario ?? "verified-release";
  return isScenarioId(scenario) ? scenario : null;
}

export function createApp(store = new DecisionStore()) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "20kb" }));
  app.use(requestLog);

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok", mode: "local-simulation", writeAccess: false, releaseCapability: false, timestamp: new Date().toISOString() });
  });

  app.get("/api/scenarios", (_request, response) => response.json({ scenarios: scenarioList }));

  app.get("/api/posture", (request, response) => {
    const scenario = readScenario(request.query);
    if (!scenario) {
      response.status(400).json({ status: "error", error: { code: "UNKNOWN_SCENARIO", message: "Choose one of the documented local scenarios." } });
      return;
    }
    response.json(generatePostureSnapshot(scenario, store));
  });

  app.get("/api/sbom", (request, response) => {
    const scenario = readScenario(request.query);
    if (!scenario) {
      response.status(400).json({ status: "error", error: { code: "UNKNOWN_SCENARIO", message: "Choose one of the documented local scenarios." } });
      return;
    }
    response.json(getScenarioEvidence(scenario).sbom);
  });

  app.get("/api/export", (request, response) => {
    const scenario = readScenario(request.query);
    if (!scenario) {
      response.status(400).json({ status: "error", error: { code: "UNKNOWN_SCENARIO", message: "Choose one of the documented local scenarios." } });
      return;
    }
    response.setHeader("Content-Disposition", `attachment; filename=supply-chain-${scenario}.json`);
    response.json(generatePostureSnapshot(scenario, store));
  });

  app.post("/api/exceptions", (request, response) => {
    const parsed = exceptionSchema.safeParse(request.body);
    if (!parsed.success || !isScenarioId(parsed.data?.scenario ?? "")) {
      response.status(400).json({ status: "error", error: { code: "INVALID_EXCEPTION", message: "Provide a valid scenario, finding, reviewer, decision, justification, and expiry date." } });
      return;
    }
    const scenario = parsed.data.scenario as ScenarioId;
    const expiry = new Date(`${parsed.data.expiresAt}T23:59:59.000Z`);
    const maximum = Date.now() + 90 * 24 * 60 * 60 * 1000;
    if (!Number.isFinite(expiry.getTime()) || expiry.getTime() <= Date.now() || expiry.getTime() > maximum) {
      response.status(400).json({ status: "error", error: { code: "INVALID_EXPIRY", message: "Exception expiry must be within the next 90 days." } });
      return;
    }
    const finding = generatePostureSnapshot(scenario, store).findings.find((item) => item.id === parsed.data.findingId);
    if (!finding) {
      response.status(404).json({ status: "error", error: { code: "FINDING_NOT_FOUND", message: "The finding is not present in this scenario." } });
      return;
    }
    if (!finding.exceptionEligible) {
      response.status(409).json({ status: "error", error: { code: "EXCEPTION_NOT_ALLOWED", message: "Integrity, provenance-binding, and missing-evidence findings cannot be waived in this lab." } });
      return;
    }
    const decision = store.record({ ...parsed.data, scenario });
    response.status(201).json({ status: "recorded", decision, safetyNotice: "Exception decision recorded locally. No release or deployment was performed." });
  });

  app.use("/api", (_request, response) => response.status(404).json({ status: "error", error: { code: "NOT_FOUND", message: "API route not found." } }));

  const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
  const webRoot = path.resolve(moduleDirectory, "..", "web");
  if (fs.existsSync(webRoot)) {
    app.use(express.static(webRoot, { maxAge: "1h", index: false }));
    app.use((request, response, next) => request.method === "GET" ? response.sendFile(path.join(webRoot, "index.html")) : next());
  }

  const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    console.error(JSON.stringify({ timestamp: new Date().toISOString(), level: "error", message: "request.failed", error: error instanceof Error ? error.message : "Unknown error" }));
    response.status(500).json({ status: "error", error: { code: "INTERNAL_ERROR", message: "The local supply-chain evaluator could not complete the request." } });
  };
  app.use(errorHandler);
  return app;
}
