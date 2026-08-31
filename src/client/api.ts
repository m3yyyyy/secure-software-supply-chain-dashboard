import type { ExceptionDecision, PostureSnapshot, ScenarioDefinition, ScenarioId } from "../types.js";

async function readJson<T>(response: Response): Promise<T> {
  const body = await response.json() as T & { error?: { message?: string } };
  if (!response.ok) throw new Error(body.error?.message ?? `Request failed with status ${response.status}.`);
  return body;
}

export async function fetchScenarios(signal?: AbortSignal) {
  const response = await fetch("/api/scenarios", { signal });
  return readJson<{ scenarios: ScenarioDefinition[] }>(response);
}

export async function fetchPosture(scenario: ScenarioId, signal?: AbortSignal) {
  const response = await fetch(`/api/posture?scenario=${encodeURIComponent(scenario)}`, { signal });
  return readJson<PostureSnapshot>(response);
}

export interface ExceptionInput {
  scenario: ScenarioId;
  findingId: string;
  decision: "approved" | "rejected";
  reviewer: string;
  justification: string;
  expiresAt: string;
}

export async function recordException(input: ExceptionInput) {
  const response = await fetch("/api/exceptions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
  return readJson<{ status: "recorded"; decision: ExceptionDecision; safetyNotice: string }>(response);
}
