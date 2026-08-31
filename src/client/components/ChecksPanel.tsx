import type { CheckResult } from "../../types.js";

const icons = { pass: "✓", fail: "×", warning: "!", nodata: "?" } as const;

export function ChecksPanel({ checks }: { checks: CheckResult[] }) {
  return (
    <section className="panel" id="controls" aria-labelledby="checks-heading">
      <div className="section-heading"><div><p className="section-label">Policy-as-code</p><h2 id="checks-heading">Explainable release controls</h2><p>Every score exposes its scope, resolution boundary, and evidence sources.</p></div><span className="pill">{checks.length} controls</span></div>
      <div className="check-grid">{checks.map((check) => <article className={`check-card ${check.status}`} key={check.id}><span className="check-icon">{icons[check.status]}</span><div className="check-copy"><code>{check.id}</code><span>{check.domain}</span><h3>{check.title}</h3><p>{check.summary}</p></div><span className={`status-badge ${check.status}`}>{check.status === "nodata" ? "NoData" : check.status}</span><dl><div><dt>Scope</dt><dd>{check.scopeCount}</dd></div><div><dt>Affected</dt><dd>{check.affectedCount}</dd></div><div><dt>Unresolved</dt><dd>{check.unresolvedCount}</dd></div><div><dt>Score</dt><dd>{check.score ?? "—"}</dd></div></dl></article>)}</div>
    </section>
  );
}
