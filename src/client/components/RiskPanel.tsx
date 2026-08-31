import type { VulnerabilityMatch } from "../../types.js";

export function RiskPanel({ matches }: { matches: VulnerabilityMatch[] }) {
  return (
    <section className="panel" id="risk" aria-labelledby="risk-heading">
      <div className="section-heading"><div><p className="section-label">Prioritized exposure</p><h2 id="risk-heading">Dependency risk queue</h2><p>Severity is enriched with exploit maturity, dependency depth, and runtime context.</p></div><span className="pill">Synthetic advisories</span></div>
      {matches.length === 0 ? <div className="empty-state"><span>✓</span><div><strong>No matching advisory fixture</strong><p>The current component versions have no match in the local synthetic feed.</p></div></div> : <div className="risk-list">{matches.map((match) => <article className="risk-card" key={match.id}><div className={`risk-score ${match.priority}`}><strong>{match.riskScore}</strong><span>risk</span></div><div className="risk-copy"><header><span className={`severity ${match.priority}`}>{match.priority}</span><code>{match.vulnerability.id}</code><span>{match.component.direct ? "Direct" : `Depth ${Math.max(1, match.dependencyPath.length - 1)}`}</span></header><h3>{match.component.name}@{match.component.version}</h3><p>{match.vulnerability.summary}</p><div className="dependency-path" aria-label="Dependency path">{match.dependencyPath.map((part, index) => <span key={part}>{index > 0 ? "→ " : ""}{part.replace("pkg:", "").replace("app:", "")}</span>)}</div><footer>{match.context.map((item) => <span key={item}>{item}</span>)}</footer></div><div className="fix-block"><small>Fixed version</small><strong>{match.vulnerability.fixedVersion ?? "None listed"}</strong><span>CVSS {match.vulnerability.cvss ?? "NoData"}</span></div></article>)}</div>}
    </section>
  );
}
