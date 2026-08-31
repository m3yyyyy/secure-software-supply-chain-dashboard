import { useDeferredValue, useState } from "react";
import type { ComponentRecord } from "../../types.js";

export function InventoryPanel({ components }: { components: ComponentRecord[] }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const filtered = deferredQuery ? components.filter((component) => [component.name, component.version, component.scope, component.licenses.join(" ")].some((value) => value.toLowerCase().includes(deferredQuery))) : components;
  return (
    <section className="panel" id="inventory" aria-labelledby="inventory-heading">
      <div className="section-heading inventory-heading"><div><p className="section-label">CycloneDX component ledger</p><h2 id="inventory-heading">SBOM inventory</h2></div><label>Search components<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, version, license…" /></label></div>
      <div className="table-wrap"><table><caption>Software bill of materials components</caption><thead><tr><th>Component</th><th>Relationship</th><th>Scope</th><th>License</th><th>Integrity</th><th>Package URL</th></tr></thead><tbody>{filtered.map((component) => <tr key={component.bomRef}><td><strong>{component.name}</strong><span>{component.version}</span></td><td><span className="cell-tag">{component.direct ? "Direct" : "Transitive"}</span></td><td>{component.scope}</td><td>{component.licenses.length ? component.licenses.join(", ") : <span className="unknown-text">NoData</span>}</td><td><span className={`verification ${component.integrity === "verified" ? "verified" : component.integrity === "mismatch" ? "failed" : "unknown"}`}>{component.integrity}</span></td><td><code>{component.purl ?? "Unavailable"}</code></td></tr>)}</tbody></table></div>
      {filtered.length === 0 ? <p className="no-results">No component matches “{query}”.</p> : null}
    </section>
  );
}
