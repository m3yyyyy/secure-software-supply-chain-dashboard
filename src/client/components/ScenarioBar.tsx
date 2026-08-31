import type { ScenarioDefinition, ScenarioId } from "../../types.js";

export function ScenarioBar({ scenarios, active, loading, onSelect }: { scenarios: ScenarioDefinition[]; active: ScenarioId; loading: boolean; onSelect: (id: ScenarioId) => void }) {
  return (
    <section className="panel scenario-panel" aria-labelledby="scenario-heading">
      <div className="section-heading">
        <div><p className="section-label">Evidence scenario</p><h2 id="scenario-heading">Challenge the release gate</h2><p>Compare trusted, compromised, and incomplete supply-chain evidence.</p></div>
        <span className="pill">Deterministic fixtures</span>
      </div>
      <div className="scenario-options" role="group" aria-label="Supply chain scenarios">
        {scenarios.map((scenario) => (
          <button key={scenario.id} className={active === scenario.id ? "selected" : ""} aria-pressed={active === scenario.id} disabled={loading} onClick={() => onSelect(scenario.id)}>
            <strong>{scenario.label}</strong><span>{scenario.impact}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
