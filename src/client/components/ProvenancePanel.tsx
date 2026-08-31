import type { PostureSnapshot } from "../../types.js";
import { shortDigest } from "../format.js";

function Verification({ value }: { value: boolean | null }) {
  return <span className={`verification ${value === true ? "verified" : value === false ? "failed" : "unknown"}`}>{value === true ? "Verified" : value === false ? "Failed" : "Unknown"}</span>;
}

export function ProvenancePanel({ snapshot }: { snapshot: PostureSnapshot }) {
  const digestMatch = snapshot.provenance.subjectDigest === null ? null : snapshot.provenance.subjectDigest === snapshot.artifact.digest;
  return (
    <section className="panel provenance-panel" aria-labelledby="provenance-heading">
      <div className="section-heading compact"><div><p className="section-label">Artifact identity</p><h2 id="provenance-heading">Provenance verification</h2></div><span className="pill">SLSA {snapshot.provenance.slsaVersion}</span></div>
      <div className="digest-block"><span>Artifact SHA-256</span><code>{shortDigest(snapshot.artifact.digest)}</code></div>
      <dl className="provenance-list">
        <div><dt>Subject digest binding</dt><dd><Verification value={digestMatch} /></dd></div>
        <div><dt>Attestation signature</dt><dd><Verification value={snapshot.provenance.signatureVerified} /></dd></div>
        <div><dt>Transparency log</dt><dd><Verification value={snapshot.provenance.transparencyLogVerified} /></dd></div>
        <div><dt>Builder identity</dt><dd><code>{snapshot.provenance.builderId.replace("https://", "")}</code></dd></div>
        <div><dt>Source commit</dt><dd><code>{snapshot.provenance.sourceCommit.slice(0, 12)}</code></dd></div>
        <div><dt>Predicate</dt><dd><code>{snapshot.provenance.predicateType}</code></dd></div>
      </dl>
    </section>
  );
}
