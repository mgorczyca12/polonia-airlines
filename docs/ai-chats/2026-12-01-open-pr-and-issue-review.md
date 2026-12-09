# Open PR and Issue Review

Goal: Review the repository's open pull requests and issue.

## Findings

- PR #57 was squash-merged at the maintainer's request: a major Dependabot upgrade of `Microsoft.Extensions.Http.Resilience` from 10.11.1 to 11.0.1. Merge commit: `c9df499a58a4f3163fd31c339258a92daaa76aca`.
- PR #57 changed only `Directory.Packages.props` and had passing backend, frontend, and dependency-policy checks.
- The tier-2 dependency review left PR #57 pending human decision because it did not run its required .NET compatibility validation. It requested issue #58.
- Subsequent GitHub CI on PR #57's tested head passed the .NET 10 Release build and full solution tests, including the shared integration test project (51 passed). That project includes GET retry and POST/DELETE non-retry cases for the resilience helper.
- The resilience helper has no production call sites; the shared project still directly references the package, so transitive dependency and runtime compatibility are relevant. The exact dependency, license, and vulnerability graph has not been independently reviewed.
- Issue #58 was updated with the maintainer's decision and validation limitations, then closed after the merge.
- GitHub reports no auto-merge request enabled on PR #57.
- The initial review withheld PR #57 for missing executed compatibility validation, not because this repository had moved to .NET 11.
- The application targets `net10.0`; `Microsoft.Extensions.Http.Resilience` 11.0.1 does not itself establish a need to migrate the whole application to .NET 11.
- MassTransit 8.5.12 was validated on .NET 10; its major-version exclusion is for keeping the Apache-2.0 v8 line rather than commercial v9+. Its EF integration has explicit targets through `net10.0`, but no explicit `net11.0` target; .NET 11 and EF Core 11 compatibility has not been validated.
- Prior summaries confirm this distinction: [the 2026-11-08 branch comparison](./2026-11-08-backend-infrastructure-observability.md) records successful isolated and repository Release builds for MassTransit 8.5.12 on the net10.0 application, while [the 2026-11-13 dependency automation summary](./2026-11-13-dependency-major-upgrade-automation.md) records preserving both framework-major routing and the MassTransit licensing exclusion.
- PR #52 was merged by squash: a GitHub Actions setup update from 1.2.1 to 1.3.1 across five generated workflow lock files.
- PR #52 had passing backend, frontend, and dependency-policy checks, and its merge commit is `b78ce47d880b4547c2d983407f2d1e04fe993c47`.

## Repository state

- Local `main` tracks `origin/main`.
- PR #57's branch was checked out at `42836f0a8c6b282f4b3ea676268434ab7eb121c3` for local tests. Afterwards, local `main` was fast-forwarded to include its merge.
- Stale branches for PRs #56, #55, #54, #52, and local squash-merged fix/refactor branches were pruned or deleted.
- After earlier branch cleanup, the only remaining remote Dependabot branch was PR #57's Http.Resilience upgrade branch.

## Checks

- Ran `gh pr list`, `gh issue list`, and targeted PR/issue detail and diff commands.
- Confirmed PR status checks through GitHub CLI.
- Inspected PR #57 backend CI logs and confirmed the Release build and solution tests passed in GitHub CI; the tier-2 workflow's separate validation was not run.
- Merged PR #52 and verified its merged state.
- Deleted stale remote branches for already-merged PRs and stale local branches.
- Fast-forwarded local `main` to `origin/main`.
- On PR #57, `dotnet test polonia-airlines.slnx -c Release` with filters excluding `RedisPostgresInventoryTests` and `ReservationBrokerWorkflowTests` built successfully but failed three `ReservationRecoveryTests`: dedicated external service settings were absent. All other 302 executed tests passed.
- Reran the solution tests with all three external-service-dependent classes excluded: 302 passed. The seating integration project had no matching tests. These exclusions require dedicated PostgreSQL, Redis and RabbitMQ.
- Ran `HttpResilienceTests` separately on the PR branch: all three cases passed.
- Posted the evidence, remaining limitations, and maintainer decision to PR #57 and issue #58; verified the PR merged and the issue closed.

## Deferred work

- Run the excluded local integration tests if dedicated PostgreSQL, Redis and RabbitMQ instances are provisioned.
- The exact restored dependency, vulnerability and transitive-license graph was not independently reviewed before the maintainer elected to merge.
