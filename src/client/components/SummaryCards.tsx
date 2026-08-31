import type { PostureSnapshot } from "../../types.js";

export function SummaryCards({ snapshot }: { snapshot: PostureSnapshot }) {
  const cards = [
    { icon: "GT", label: "Release gate", value: snapshot.gate.status.replace("-", " "), note: "Policy result", tone: snapshot.gate.status },
    { icon: "◈", label: "Posture score", value: snapshot.summary.postureScore === null ? "NoData" : `${snapshot.summary.postureScore}/100`, note: `${snapshot.checks.length - snapshot.summary.noDataChecks} controls assessed`, tone: "score" },
    { icon: "!", label: "Vulnerability matches", value: String(snapshot.summary.vulnerabilityMatches), note: `${snapshot.summary.criticalMatches} critical · ${snapshot.summary.highMatches} high`, tone: snapshot.summary.criticalMatches ? "blocked" : "neutral" },
    { icon: "PK", label: "Components", value: String(snapshot.summary.totalComponents), note: `${snapshot.summary.runtimeComponents} runtime · ${snapshot.summary.directComponents} direct`, tone: "neutral" }
  ];
  return <section className="summary-grid" aria-label="Supply chain posture summary">{cards.map((card) => <article className={`summary-card ${card.tone}`} key={card.label}><span className="summary-icon">{card.icon}</span><div><span>{card.label}</span><strong>{card.value}</strong><small>{card.note}</small></div></article>)}</section>;
}
