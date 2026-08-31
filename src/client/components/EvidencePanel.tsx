import type { EvidenceSource } from "../../types.js";
import { formatTime } from "../format.js";

export function EvidencePanel({ sources }: { sources: EvidenceSource[] }) {
  return (
    <section className="panel" aria-labelledby="evidence-heading">
      <div className="section-heading"><div><p className="section-label">Evidence ledger</p><h2 id="evidence-heading">Collection completeness</h2><p>Scoring stops when a required source is partial or missing.</p></div><span className="pill">Fail closed</span></div>
      <div className="source-grid">{sources.map((source) => <article className={`source-card ${source.state}`} key={source.id}><header><span className="source-dot" /><span className={`status-badge ${source.state}`}>{source.state}</span></header><h3>{source.label}</h3><code>{source.format}</code><p>{source.note}</p><footer><span>{source.records} records</span><time dateTime={source.collectedAt}>{formatTime(source.collectedAt)}</time></footer></article>)}</div>
    </section>
  );
}
