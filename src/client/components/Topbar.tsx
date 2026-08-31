import type { PostureSnapshot } from "../../types.js";
import { formatTime, shortDigest } from "../format.js";

export function Topbar({ snapshot, loading, onRefresh }: { snapshot: PostureSnapshot; loading: boolean; onRefresh: () => void }) {
  const scenario = encodeURIComponent(snapshot.activeScenario.id);
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">Software delivery assurance</p>
        <h1>Supply chain control room</h1>
        <p>Evidence-backed release gates with explainable, approval-controlled exceptions.</p>
      </div>
      <div className="top-actions">
        <div className="artifact-chip"><span>Artifact</span><strong>{snapshot.artifact.name}@{snapshot.artifact.version}</strong><code>{shortDigest(snapshot.artifact.digest)}</code></div>
        <div className="freshness"><i /><span>Evidence evaluated<small>{snapshot.activeScenario.id} · {formatTime(snapshot.generatedAt)}</small></span></div>
        <button className="icon-button" aria-label="Refresh supply-chain evidence" disabled={loading} onClick={onRefresh}>{loading ? "…" : "↻"}</button>
        <a className="secondary-button" href={`/api/sbom?scenario=${scenario}`}>SBOM JSON</a>
        <a className="secondary-button" href={`/api/export?scenario=${scenario}`}>Export report</a>
      </div>
    </header>
  );
}
