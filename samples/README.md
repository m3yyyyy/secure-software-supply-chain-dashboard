# Synthetic evidence fixtures

These files document the evidence shapes represented in the dashboard. Every organization, package, advisory, artifact, digest, and identity is fictional.

- `verified-release.cdx.json` — CycloneDX 1.7-shaped SBOM fixture.
- `build-provenance.json` — in-toto statement with a SLSA provenance v1 predicate.
- `osv-advisories.json` — OSV-shaped synthetic advisory fixtures.
- `release-policy.json` — local release gate configuration.

The running app uses typed equivalents in `src/scenarios.ts` so scenarios can change individual evidence properties deterministically. These files are educational samples and should be validated independently before use with production tooling.
