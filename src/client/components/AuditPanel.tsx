import type { AuditEvent } from "../../types.js";
import { formatTime } from "../format.js";

export function AuditPanel({ events }: { events: AuditEvent[] }) {
  return (
    <section className="panel" id="audit" aria-labelledby="audit-heading">
      <div className="section-heading"><div><p className="section-label">Append-only session history</p><h2 id="audit-heading">Decision audit trail</h2></div><span className="pill">{events.length} events</span></div>
      <ol className="timeline">{events.map((event) => <li key={event.id}><span className={`timeline-dot ${event.type}`} /><div><header><span>{event.type}</span><time dateTime={event.timestamp}>{formatTime(event.timestamp)}</time></header><strong>{event.message}</strong><small>{event.actor}</small></div></li>)}</ol>
    </section>
  );
}
