# Security policy

## Supported version

Only the latest commit on `main` is supported. This project is a portfolio lab, not a production release-security product.

## Enforced safety boundaries

- Every repository, package, advisory, artifact, identity, and digest is synthetic.
- The app never downloads, installs, imports, or executes an assessed package.
- There is no release, deployment, registry-write, shell-execution, or infrastructure-change route.
- Exception decisions are local in-memory audit records; `releasePerformed` is always `false`.
- Provenance digest mismatches, integrity failures, and missing evidence cannot be waived.
- Missing required evidence becomes unscored `NoData` and keeps the release gate closed.
- License output represents a configurable policy fixture and is not legal advice.
- The production container runs as a non-root user; Compose drops all Linux capabilities and uses a read-only filesystem.

Do not connect the demo directly to a production registry or CI system without authentication, authorization, secret management, tenant isolation, signed evidence verification, durable append-only auditing, rate limits, and independent security review.

## Reporting a vulnerability

Please use a private GitHub security advisory rather than a public issue. Include the affected route or component, reproduction steps, impact, and a proposed mitigation if available.
