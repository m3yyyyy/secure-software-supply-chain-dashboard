import { useState } from "react";
import type { Finding } from "../../types.js";
import type { ExceptionInput } from "../api.js";

const futureDate = () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

interface ReviewPanelProps {
  findings: Finding[];
  submitting: boolean;
  onSubmit: (input: Omit<ExceptionInput, "scenario">) => Promise<void>;
}

export function ReviewPanel({ findings, submitting, onSubmit }: ReviewPanelProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewer, setReviewer] = useState("Portfolio reviewer");
  const [justification, setJustification] = useState("");
  const [expiresAt, setExpiresAt] = useState(futureDate);
  const selected = findings.find((finding) => finding.id === selectedId)
    ?? findings.find((finding) => finding.exceptionEligible)
    ?? findings[0];
  const canSubmit = Boolean(
    selected?.exceptionEligible
    && selected.exceptionStatus === "pending"
    && reviewer.trim().length >= 2
    && justification.trim().length >= 12
    && expiresAt
    && !submitting
  );

  const choose = (finding: Finding) => {
    setSelectedId(finding.id);
    setJustification("");
  };

  const decide = async (decision: "approved" | "rejected") => {
    if (!selected || !canSubmit) return;
    try {
      await onSubmit({ findingId: selected.id, decision, reviewer, justification, expiresAt });
      setJustification("");
    } catch {
      // The parent exposes the validated API message in the dashboard error banner.
    }
  };

  const pendingCount = findings.filter((finding) => finding.exceptionStatus === "pending").length;

  return (
    <section className="panel" id="exceptions" aria-labelledby="review-heading">
      <div className="section-heading">
        <div>
          <p className="section-label">Human exception gate</p>
          <h2 id="review-heading">Review policy exceptions</h2>
          <p>Time-bound decisions are audited but never promote an artifact.</p>
        </div>
        <span className="pill">{pendingCount} pending</span>
      </div>

      {findings.length === 0 ? (
        <div className="empty-state">
          <span>✓</span>
          <div>
            <strong>No exception requests</strong>
            <p>The verified release satisfies every local policy fixture.</p>
          </div>
        </div>
      ) : (
        <div className="review-layout">
          <div className="finding-list">
            {findings.map((finding) => (
              <button
                type="button"
                className={selected?.id === finding.id ? "selected" : ""}
                onClick={() => choose(finding)}
                key={finding.id}
              >
                <span className={`severity ${finding.severity}`}>{finding.severity}</span>
                <strong>{finding.title}</strong>
                <small>{finding.exceptionEligible ? finding.evidence : `Non-waivable · ${finding.evidence}`}</small>
                <span className="decision-state">{finding.exceptionStatus}</span>
              </button>
            ))}
          </div>

          {selected ? (
            <form className="decision-form" onSubmit={(event) => event.preventDefault()}>
              <div className="form-title">
                <span>{selected.checkId}</span>
                <h3>{selected.title}</h3>
              </div>
              <div className="plan-box">
                <small>Policy rule</small>
                <p>{selected.policyRule}</p>
              </div>
              <div className="plan-box">
                <small>Proposed response</small>
                <p>{selected.proposedResponse}</p>
              </div>

              {selected.exceptionEligible ? (
                <>
                  <label>
                    Reviewer
                    <input value={reviewer} maxLength={80} onChange={(event) => setReviewer(event.target.value)} />
                  </label>
                  <label>
                    Exception expiry
                    <input type="date" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
                  </label>
                  <label>
                    Decision justification
                    <textarea
                      value={justification}
                      maxLength={600}
                      onChange={(event) => setJustification(event.target.value)}
                      placeholder="Explain the evidence, owner, and compensating control…"
                    />
                  </label>
                  <div className="safety-line">
                    <span>⊘</span>
                    Decision records intent only. No release or deployment will run.
                  </div>
                  <div className="decision-actions">
                    <button className="reject-button" type="button" disabled={!canSubmit} onClick={() => decide("rejected")}>
                      Reject exception
                    </button>
                    <button className="approve-button" type="button" disabled={!canSubmit} onClick={() => decide("approved")}>
                      {submitting ? "Recording…" : "Approve exception"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="locked-panel">
                  <span>LOCKED</span>
                  <strong>This finding cannot be waived.</strong>
                  <p>Restore trusted evidence or remediate the integrity/provenance failure.</p>
                </div>
              )}
            </form>
          ) : null}
        </div>
      )}
    </section>
  );
}
