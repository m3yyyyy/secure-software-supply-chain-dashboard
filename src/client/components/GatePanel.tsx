import type { PostureSnapshot } from "../../types.js";
import { titleCase } from "../format.js";

export function GatePanel({ snapshot }: { snapshot: PostureSnapshot }) {
  const counts = snapshot.checks.reduce<Record<string, number>>((accumulator, check) => {
    accumulator[check.status] = (accumulator[check.status] ?? 0) + 1;
    return accumulator;
  }, {});
  return (
    <section className="panel gate-panel" id="gate" aria-labelledby="gate-heading">
      <div className="section-heading compact"><div><p className="section-label">Policy decision</p><h2 id="gate-heading">Release gate</h2></div><span className={`status-badge ${snapshot.gate.status}`}>{titleCase(snapshot.gate.status)}</span></div>
      <div className={`gate-orb ${snapshot.gate.status}`}><span>{snapshot.summary.postureScore ?? "?"}</span><small>posture</small></div>
      <h3>{snapshot.gate.reason}</h3>
      <p className="muted">Exceptions record a review decision only. They never trigger a build, release, or deployment.</p>
      <div className="gate-counts">
        <div><strong>{counts.pass ?? 0}</strong><span>Passed</span></div>
        <div><strong>{counts.fail ?? 0}</strong><span>Failed</span></div>
        <div><strong>{counts.warning ?? 0}</strong><span>Review</span></div>
        <div><strong>{counts.nodata ?? 0}</strong><span>NoData</span></div>
      </div>
      <div className="safety-callout"><span>⊘</span><p><strong>Release capability absent</strong>No `/release`, package execution, or deployment route exists.</p></div>
    </section>
  );
}
