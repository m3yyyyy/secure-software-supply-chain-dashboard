import { startTransition, useCallback, useEffect, useState } from "react";
import type { PostureSnapshot, ScenarioDefinition, ScenarioId } from "../types.js";
import { fetchPosture, fetchScenarios, recordException, type ExceptionInput } from "./api.js";

export function usePosture() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("verified-release");
  const [scenarios, setScenarios] = useState<ScenarioDefinition[]>([]);
  const [snapshot, setSnapshot] = useState<PostureSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([fetchScenarios(controller.signal), fetchPosture("verified-release", controller.signal)])
      .then(([scenarioResult, posture]) => {
        setScenarios(scenarioResult.scenarios);
        setSnapshot(posture);
        setError(null);
      })
      .catch((reason: unknown) => {
        if ((reason as Error).name !== "AbortError") setError(reason instanceof Error ? reason.message : "The posture evidence could not be loaded.");
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const selectScenario = useCallback(async (next: ScenarioId) => {
    setScenarioId(next);
    setLoading(true);
    try {
      const posture = await fetchPosture(next);
      startTransition(() => setSnapshot(posture));
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The scenario could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setSnapshot(await fetchPosture(scenarioId));
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The evidence could not be refreshed.");
    } finally {
      setLoading(false);
    }
  }, [scenarioId]);

  const submitException = useCallback(async (input: Omit<ExceptionInput, "scenario">) => {
    setSubmitting(true);
    try {
      await recordException({ ...input, scenario: scenarioId });
      setSnapshot(await fetchPosture(scenarioId));
      setError(null);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "The decision could not be recorded.";
      setError(message);
      throw new Error(message);
    } finally {
      setSubmitting(false);
    }
  }, [scenarioId]);

  return { scenarioId, scenarios, snapshot, loading, submitting, error, setError, selectScenario, refresh, submitException };
}
