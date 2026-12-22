# Local Docker stack

The root Compose file builds the three .NET 10 services, the TanStack Start
Node server, and an unprivileged Nginx reverse proxy. PostgreSQL 18, Redis 8,
and RabbitMQ 4 use persistent named volumes. Published ports bind to localhost
only. This is local development configuration, not a production deployment.

## Prerequisites

- Docker Desktop running Linux containers.
- Copy [`.env.example`](../.env.example) to `.env` at the repository root and
  supply PostgreSQL and RabbitMQ passwords. Keep `.env` out of source control.
  Use connection-string-safe passwords (for example random letters and digits);
  the PostgreSQL password is interpolated into an Npgsql connection string.
- Backends use Apache-2.0 licensed MassTransit 8.5.12; no MassTransit license
  key is required. Compose disables anonymous MassTransit usage telemetry.
- Apply the checked-in initial EF migrations before using backend workflows.
  The hosts deliberately do not create or migrate schemas, and Compose has no
  migration jobs yet. Follow the [migration commands](../docs/architecture/database-deployments.md#current-local-migration-commands)
  with local connections to each database. Migrations include saga/inbox/outbox
  tables, uniqueness constraints, and seating's inventory mutation guard.
  See the [booking](../backend/booking-service/README.md) and
  [seating](../backend/seating-service/README.md) provisioning requirements.

## Starting

Run commands from the repository root:

```powershell
Copy-Item .env.example .env
# Edit .env before continuing.
docker compose config --quiet
docker compose up -d --wait postgres redis rabbitmq
```

PostgreSQL creates `polonia_flight`, `polonia_booking`, and `polonia_seating`
on the first initialization of its volume. These databases are empty: apply
reviewed schemas and provision trusted flight/cabin/seat/catalog data separately.
The initialization script does not run again against an existing volume.

After schema provisioning:

```powershell
docker compose up -d --build --wait
docker compose ps
docker compose logs -f booking-service seating-service
```

### Optional local sample data

For manual testing, an explicit one-shot seed creates synthetic ORD/KRK flights
in both directions for the next 14 UTC dates, an Economy Light USD fare and
20 cabin-only inventory places per flight. It creates no physical seat map.
Apply all three migrations first; the seed does not migrate schemas. It refuses
existing flight, airport, fare, price, reservation or inventory data and does
not overwrite or delete data. It is not a production provisioning tool.

Stop the three backends while provisioning, then run from the repository root:

```powershell
docker compose stop flight-service booking-service seating-service
docker compose -f compose.yaml -f compose.local-seed.yaml run --rm --build local-seed
```

The seed writes to three separate databases, so a failure can leave partial data.
Inspect the failure and database state before retrying; do not reset volumes
without deliberately deciding to discard their contents. Rerunning after a
successful seed is refused. Start the backends again using the same Compose files
you normally use, including telemetry overlays if enabled. Search for ORD to
KRK or KRK to ORD on one of the printed UTC dates.

For a backend-free UI preview, use the web app's local mock mode described in
the [development setup](../docs/architecture/development.md). It runs with
`pnpm dev` and requires no Docker containers:

The shared backend Dockerfile accepts `SERVICE` as a build argument and preserves
the root central NuGet package policy. All application runtime images run as
non-root users. Frontend production startup uses srvx to serve client assets and
forward dynamic requests to the built TanStack Start fetch handler.

## Optional Honeycomb telemetry

To enable backend traces, metrics and redacted structured logs, supply
`HONEYCOMB_API_KEY` in the ignored root `.env` and include the opt-in overlay:

```powershell
docker compose -f compose.yaml -f compose.telemetry.yaml config --quiet
docker compose -f compose.yaml -f compose.telemetry.yaml up -d --build --wait
```

Only the shared collector receives the ingest key. Application services send
OTLP on the private Docker network; collector OTLP ports are not published.
Collector liveness is available at `http://localhost:13133/`, but does not prove
Honeycomb ingestion. Use both files for `logs`, `ps` and `down`.
Normal Compose does not require a Honeycomb key.
See [observability setup](../docs/architecture/observability.md) for dataset
routing, safe log redaction, local verification and production limitations.

For error traces plus a 5% normal baseline, append
`-f compose.telemetry.sampled.yaml` to the commands above and to `logs`, `ps`,
and `down`. This opt-in overlay merges a separate sampling configuration after
the default collector file. Metrics remain unsampled and Warning+ logs remain
privacy-filtered. See the [sampling policy and buffering limits](../docs/architecture/observability.md#optional-error-focused-sampling).

## Endpoints

| Component | Default local endpoint |
| --- | --- |
| Web through Nginx | http://localhost:8080 |
| Flight API | http://localhost:5101 |
| Booking API | http://localhost:5102 |
| Seating liveness | http://localhost:5103/health |
| PostgreSQL | localhost:5432 |
| Redis | localhost:6379 |
| RabbitMQ AMQP | localhost:5672 |
| RabbitMQ management | http://localhost:15672 |

Override host ports in `.env` if they conflict with existing local services.
Container-to-container connections use service names and standard internal ports.
Nginx forwards the frontend's routes and assets; no SPA/static conversion is made.
The normal web app calls the flight and booking services through its server-side
API layer; use the local mock mode above when those services are not running.

Backend checks verify only that the HTTP listener is reachable, not schema
readiness or successful business workflows. Nginx's `/health` checks Nginx only;
the Node server has a separate page-response health check. Backends run in
Production, so development OpenAPI endpoints are not exposed.

Local endpoints use HTTP, with no TLS termination added. Do not use real guest
tokens, deployed credentials, or sensitive customer data in this setup. Production
needs HTTPS, proper proxy trust configuration, private infrastructure, separate
database roles, secret management, and reviewed deployment migrations.

## Stopping

```powershell
docker compose down
```

This retains data volumes. `docker compose down --volumes` permanently removes
this stack's databases, broker state, and Redis data; use it only when deliberately
discarding this local stack. Changing passwords in `.env` does not update accounts
already stored in PostgreSQL or RabbitMQ volumes.
