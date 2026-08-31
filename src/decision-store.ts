import crypto from "node:crypto";
import type { ExceptionDecision, ScenarioId } from "./types.js";

interface RecordDecisionInput {
  scenario: ScenarioId;
  findingId: string;
  decision: "approved" | "rejected";
  reviewer: string;
  justification: string;
  expiresAt: string;
}

export class DecisionStore {
  private readonly decisions = new Map<string, ExceptionDecision>();

  private key(scenario: ScenarioId, findingId: string) {
    return `${scenario}:${findingId}`;
  }

  record(input: RecordDecisionInput): ExceptionDecision {
    const decision: ExceptionDecision = {
      id: crypto.randomUUID(),
      findingId: input.findingId,
      decision: input.decision,
      reviewer: input.reviewer,
      justification: input.justification,
      expiresAt: `${input.expiresAt}T23:59:59.000Z`,
      decidedAt: new Date().toISOString(),
      releasePerformed: false
    };
    this.decisions.set(this.key(input.scenario, input.findingId), decision);
    return decision;
  }

  get(scenario: ScenarioId, findingId: string) {
    return this.decisions.get(this.key(scenario, findingId));
  }

  list(scenario: ScenarioId) {
    return [...this.decisions.entries()]
      .filter(([key]) => key.startsWith(`${scenario}:`))
      .map(([, decision]) => decision);
  }
}
