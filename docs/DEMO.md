# Five-minute demo script

## 1. Establish the safety boundary

Open the dashboard and point out **Read-only lab**. Explain that every package, advisory, artifact, and identity is synthetic. The app cannot download a package, release an artifact, or deploy infrastructure.

## 2. Show a verified release

Keep **Verified release** selected. Show the approved gate, 100 posture score, complete evidence ledger, artifact digest binding, signature verification, transparency-log verification, and clean SBOM inventory.

## 3. Trace a transitive critical exposure

Select **Transitive compromise**. Show the blocked gate, then follow the dependency path from the application through `aurora-router` and `query-stitch` to `archive-kit`. Explain the risk score using severity, active-exploitation fixture, runtime scope, and transitive depth.

## 4. Explain non-waivable trust failures

Open the provenance digest and integrity findings in **Review policy exceptions**. Show that the decision form is locked. These findings require trusted evidence or remediation and cannot be approved away.

## 5. Record a controlled exception

Select the eligible vulnerability finding, enter a reviewer, justification, and expiry within 90 days, then approve or reject it. Show the audit event and the explicit `releasePerformed: false` boundary. The release gate remains blocked.

## 6. Demonstrate fail-closed evidence

Select **Evidence unavailable**. Show six `NoData` checks, a null posture score, partial/missing sources, and an evidence-required release gate.

## 7. Show engineering quality

Open `/api/posture?scenario=critical-transitive`, `/api/sbom?scenario=verified-release`, the test suite, GitHub Actions workflow, container hardening, `SECURITY.md`, and the standards links in the README.
