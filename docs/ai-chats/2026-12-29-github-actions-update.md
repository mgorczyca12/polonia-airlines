# GitHub Actions dependency update

- Updated PR #67's `actions/setup-node` pin to v7.2.0 in the agent workflow
  sources and aligned the setup action and compiler with gh-aw v1.5.2.
- Regenerated all five agent workflow lock files and updated the action cache
  and dependency update instructions. The compiler also refreshed generated
  MCP container pins and runtime configuration.
- Verified both action tags and the downloaded compiler checksum. Compilation
  and validation passed with three warnings concerning the existing unrestricted
  PR push target and `pull_request_target` trigger. All 46 dependency policy
  tests and `git diff --check` passed.
- Generated runtime changes have not been verified by a live agent workflow run.
  Remote PR checks must pass before merging.
