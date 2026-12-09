# Local sample data

Previous session: [open PR and issue review](./2026-12-01-open-pr-and-issue-review.md).

## Goal and decisions

- Investigated local sampled-telemetry errors: services reported missing PostgreSQL
  tables, and a flight request returned backend 500 and web 502. Compose does not
  apply migrations, and health checks do not prove schema readiness.
- Chose an explicitly invoked local sample-data seed rather than automatic
  startup seeding.

## Changes

- Added the opt-in Compose seed overlay and local seed tool. After migrations,
  it creates synthetic ORD/KRK flights, USD fares and cabin-only capacity for
  14 future UTC dates. It rejects existing relevant business data and uses the
  seating mutation guard; it does not migrate or overwrite databases.
- Documented prerequisites, invocation and partial-failure limitations in the
  Docker and development architecture documentation.
- Preserved the pre-existing aircraft controller modification.

## Checks and follow-up

- Local seed Release build, Compose configuration, container image build and
  targeted C# formatting checks passed.
- Against temporary isolated PostgreSQL databases, the seed rejected missing
  migrations, succeeded after all three migrations, rejected a repeat, and
  produced 28 matching flight, price and inventory references and one fare.
  Temporary databases and their network were removed. The EF tool emitted its
  existing version warning; the seed container emitted a missing GSSAPI-library
  warning but completed successfully.
- Initial validation attempts exposed a container publish-file collision and
  test-harness quoting/readiness issues; these were corrected before the final
  passing checks.
- At the user's request, verified the local databases already had their initial
  migrations and no relevant business data, stopped the stack without removing
  volumes, ran the seed, and restarted with sampled telemetry. Compose health
  checks passed, the collector health endpoint returned 200, and web API reads
  returned the seeded flight and USD fare. Collector logs contained no
  error/fatal-severity entries shortly after startup; Honeycomb ingestion was
  not independently verified.
- Browser-to-booking validation of the new seed remains to be done; existing
  data or partial seed failures require inspection rather than an automatic reset.
- Investigated checkout 403: the browser used `127.0.0.1:8080` while the web
  container's configured origin was `localhost:8080`. A non-mutating POST probe
  confirmed the former was rejected and the latter passed the origin guard.
  Use the configured browser origin; no application configuration was changed.
