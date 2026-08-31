# Secure Software Supply Chain Dashboard

[![CI](https://github.com/m3yyyyy/secure-software-supply-chain-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/m3yyyyy/secure-software-supply-chain-dashboard/actions/workflows/ci.yml)
![Node.js 22](https://img.shields.io/badge/Node.js-22-5FA04E?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Safety](https://img.shields.io/badge/execution-local%20simulation-C7F464)
![License](https://img.shields.io/badge/license-MIT-white)

[**Open the live dashboard**](https://secure-software-supply-chain-dashboard.onrender.com) · [API health](https://secure-software-supply-chain-dashboard.onrender.com/api/health)

**ChainGuard Control** is a local-first DevSecOps portfolio lab that turns software supply-chain evidence into an explainable release decision. It inventories a CycloneDX SBOM, correlates synthetic OSV advisories, verifies SLSA provenance and artifact attestations, applies license and integrity policy, and keeps the release gate closed whenever evidence is unsafe or unknown.

The project demonstrates a modern 2026 engineering theme—software supply-chain security—without pretending to be a production scanner. Every package, advisory, identity, repository, and digest is fictional. Nothing is downloaded, installed, executed, released, or deployed by the application.

## Dashboard preview

![ChainGuard Control dashboard showing a verified release](docs/screenshots/dashboard-overview.png)

![Blocked release with a transitive dependency risk path](docs/screenshots/dependency-risk.png)

## What this project demonstrates

- Typed ingestion of **CycloneDX 1.7**, **SLSA 1.2 provenance**, and **OSV 1.9-shaped** local evidence.
- Dependency-graph traversal from an application to direct and transitive packages.
- Explainable vulnerability prioritization using severity, exploit maturity, runtime scope, and dependency context.
- Fail-closed `NoData` handling: incomplete evidence is unscored and cannot silently improve posture.
- Release-policy checks for SBOM completeness, vulnerabilities, provenance, attestations, licenses, and integrity.
- Human approval/reject workflow with reviewer, justification, expiry, and audit history.
- Non-waivable provenance, integrity, and evidence-availability failures.
- Structured JSON APIs, deterministic scenarios, CI, container hardening, and production-style logging.
- Dependabot coverage for npm packages and GitHub Actions dependencies.

## Architecture

```mermaid
flowchart LR
    A[Local evidence fixtures] --> B[Typed evidence loader]
    B --> C[Dependency graph and risk engine]
    B --> D[Six policy controls]
    C --> E[Explainable findings]
    D --> F{Release gate}
    E --> F
    F -->|complete and clean| G[Approved simulation]
    F -->|confirmed blocker| H[Blocked]
    F -->|missing evidence| I[Evidence required]
    E --> J[Human exception review]
    J --> K[In-memory audit record]
    K -. never executes .-> F
    C --> L[Express JSON API]
    D --> L
    L --> M[React control-room UI]
```

The React client and Express API are compiled separately and served by one Node.js process in production. Evaluation is deterministic: selecting a scenario loads local typed fixtures, computes the complete snapshot, and returns the same evidence contract to the UI and API consumers.

## Evidence contract

| Source | Local format | What is evaluated | Unknown-state behavior |
| --- | --- | --- | --- |
| SBOM | CycloneDX 1.7-shaped JSON | Components, Package URLs, dependency edges, licenses, integrity | Affected controls become `NoData` |
| Vulnerabilities | OSV 1.9-shaped synthetic records | Ecosystem/name/version matches, severity, exploit maturity, fixes | Vulnerability control becomes `NoData` |
| Provenance | in-toto statement with SLSA provenance v1 predicate | Source commit, builder, subject digest, signature, transparency log | Provenance and attestation controls become `NoData` |
| Release policy | Local JSON | Required sources, block severities, license allow/deny rules | Gate remains closed |

These formats are represented by educational fixtures rather than live registry or advisory calls. See [`samples/`](samples/) for portable examples and [`src/scenarios.ts`](src/scenarios.ts) for the typed scenario data used at runtime.

## Policy controls

| Control | Weight | Purpose |
| --- | ---: | --- |
| `SUPPLY-SBOM-001` | 15% | Require a complete component inventory with canonical Package URLs |
| `SUPPLY-VULN-001` | 25% | Block configured critical/high vulnerability matches |
| `SUPPLY-PROV-001` | 20% | Bind provenance to the exact artifact SHA-256 digest |
| `SUPPLY-ATTEST-001` | 15% | Require signature and transparency-log verification |
| `SUPPLY-LICENSE-001` | 10% | Apply a local license-policy fixture; this is not legal advice |
| `SUPPLY-INTEGRITY-001` | 15% | Require component integrity to match trusted lock evidence |

Only assessed controls contribute to the weighted score. If required evidence is partial or missing, affected controls retain their full scope, return `score: null`, contribute zero assessed weight, and hold the gate at `evidence-required`.

## Built-in scenarios

| Scenario | Expected result | Demonstrates |
| --- | --- | --- |
| **Verified release** | `approved`, score 100 | Complete evidence and a clean release candidate |
| **Transitive compromise** | `blocked` | Critical transitive exposure, direct high exposure, digest mismatch, denied license, and integrity mismatch |
| **Evidence unavailable** | `evidence-required`, score `null` | Six `NoData` controls and fail-closed decision-making |

The compromised scenario traces a critical issue through this dependency path:

```text
checkout-api → aurora-router → query-stitch → archive-kit
```

All names and advisory IDs in that path are synthetic.

## Risk model

The lab starts with a severity base score, then adds bounded context:

- Active-exploitation fixture: `+10`
- Proof-of-concept fixture: `+5`
- Runtime dependency: `+5`
- Direct dependency: `+5`
- Maximum score: `100`

The score explains prioritization; it does **not** claim runtime reachability, exploitability in a real environment, business impact, or authoritative threat intelligence. Production use would require signed evidence verification, live advisory feeds, reachability analysis, asset context, and independent security review.

## Human review and safety boundary

Eligible vulnerability and license findings can receive a simulated approval or rejection. Each decision requires:

- reviewer identity;
- a justification of at least 12 characters;
- an expiry date within 90 days.

Decisions are stored only in memory and added to the audit timeline. They do not clear confirmed blockers and always return `releasePerformed: false`. Provenance digest mismatches, component integrity mismatches, and missing required evidence cannot be waived. There is deliberately no `/release` or `/deploy` endpoint.

Read the complete boundary in [`SECURITY.md`](SECURITY.md).

## API

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Runtime mode and release-capability status |
| `GET` | `/api/scenarios` | Deterministic scenario catalog |
| `GET` | `/api/posture?scenario=verified-release` | Complete structured posture snapshot |
| `GET` | `/api/sbom?scenario=verified-release` | Scenario SBOM document |
| `GET` | `/api/export?scenario=critical-transitive` | Downloadable JSON posture export |
| `POST` | `/api/exceptions` | Record a local approval/reject decision |

Example health response:

```json
{
  "status": "ok",
  "mode": "local-simulation",
  "writeAccess": false,
  "releaseCapability": false,
  "timestamp": "2026-08-31T00:00:00.000Z"
}
```

## Beginner-friendly stack

- **TypeScript** provides one data contract across the policy engine, API, tests, and UI.
- **Express 5** keeps the JSON API small and easy to inspect.
- **React 19 + Vite** provides a responsive dashboard without a heavy full-stack framework.
- **Zod** validates exception requests at the API boundary.
- **Node's built-in test runner** avoids a separate test framework while still testing domain and HTTP behavior.

This stack is intentionally coherent: one language, one package manager, and one production process.

## Local development

Requirements: [Node.js 22 LTS](https://nodejs.org/) and npm.

### Windows PowerShell

```powershell
git clone https://github.com/m3yyyyy/secure-software-supply-chain-dashboard.git
Set-Location .\secure-software-supply-chain-dashboard
npm.cmd ci
npm.cmd run dev
```

### macOS or Linux

```bash
git clone https://github.com/m3yyyyy/secure-software-supply-chain-dashboard.git
cd secure-software-supply-chain-dashboard
npm ci
npm run dev
```

Open `http://localhost:5175`. Vite proxies `/api` requests to the Express server on port `4400`.

Copy [`.env.example`](.env.example) only if you want to change the default host or port. No API key, cloud account, database, registry, or security product is required.

## Verification

```powershell
npm.cmd run check
```

The command performs strict server/client type checking, compiles and runs the domain/API tests, and creates the production server and web bundles. Tests cover all three gate outcomes, dependency-path matching, exception constraints, non-waivable findings, structured APIs, and the absence of release/deploy routes.

## Production build

```powershell
npm.cmd run build
npm.cmd start
```

Open `http://localhost:4400`. The server resolves the built web bundle relative to its compiled module path, so it does not depend on the shell's current folder.

## Docker

```powershell
docker compose up --build
```

The runtime image uses a non-root user. Compose makes the container filesystem read-only, drops Linux capabilities, and enables `no-new-privileges`.

## Deploy on Render

[`render.yaml`](render.yaml) defines one free Node web service with `/api/health` as its health check. In Render:

1. Choose **New + → Blueprint**.
2. Connect this repository.
3. Confirm the service name `secure-software-supply-chain-dashboard`.
4. Apply the blueprint and wait for `Live`.
5. Open the service URL; the dashboard is served from `/`.

The free tier can sleep when inactive, so the first request may take longer. No environment secrets are required.

Production: [secure-software-supply-chain-dashboard.onrender.com](https://secure-software-supply-chain-dashboard.onrender.com)

## Project structure

```text
.
├── src/
│   ├── client/          # React dashboard and feature panels
│   ├── app.ts           # Express routes and validation boundary
│   ├── evaluator.ts     # Graph traversal, controls, findings, and gate
│   ├── scenarios.ts     # Deterministic typed evidence fixtures
│   └── types.ts         # Shared domain contract
├── tests/               # Domain and API behavior tests
├── samples/             # Portable SBOM, provenance, OSV, and policy examples
├── docs/                # Demo guide and screenshots
├── .github/workflows/   # Locked CI verification
├── Dockerfile
├── docker-compose.yml
└── render.yaml
```

## Standards and references

- [CycloneDX specification](https://cyclonedx.org/specification/overview/) — SBOM structure and dependency relationships.
- [SLSA specification 1.2](https://slsa.dev/spec/v1.2/) and [provenance format](https://slsa.dev/spec/v1.2/provenance) — build provenance concepts.
- [OpenSSF OSV schema](https://ossf.github.io/osv-schema/) and [OSV API](https://google.github.io/osv.dev/api/) — vulnerability record and query conventions.
- [GitHub artifact attestations](https://docs.github.com/en/actions/concepts/security/artifact-attestations) — signed build provenance and verification concepts.

The project uses these standards as local learning fixtures. It does not claim conformance certification or replace their official validators.

## Roadmap

- Validate imported CycloneDX documents against the official JSON schema.
- Add an authenticated, read-only GitHub artifact-attestation importer.
- Query OSV in an opt-in network mode with caching and provenance metadata.
- Add VEX/OpenVEX status handling and reachability evidence.
- Persist append-only decisions with role-based authorization.
- Export SARIF and policy-as-code results for CI review.
- Verify Sigstore bundles and trusted builder identities.
- Add multi-artifact comparison and release-candidate history.

## Resume-ready description

> Built a TypeScript/React software supply-chain security dashboard that evaluates CycloneDX SBOMs, synthetic OSV vulnerability data, SLSA provenance, attestations, licenses, and package integrity. Implemented dependency-path risk scoring, fail-closed `NoData` controls, non-waivable trust failures, human-reviewed exceptions, structured APIs, audit trails, automated tests, CI, and hardened container/deployment configuration.

## Repository About

**Description:** Local-first DevSecOps dashboard for SBOM risk, SLSA provenance, attestations, policy gates, and human-reviewed exceptions.

**Topics:** `devsecops`, `software-supply-chain`, `sbom`, `cyclonedx`, `slsa`, `osv`, `provenance`, `typescript`, `react`, `express`, `security-automation`, `portfolio-project`

## License

Released under the [MIT License](LICENSE).
