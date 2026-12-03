# 0006. The harness files and checks its own issues with itself

- **Status:** accepted (owner, 2026-12-02)

## Context

The harness's own work needs issues too. If they followed other rules, or lived in another repo, the tool would never
be tested on a real repo before a project relies on it, and the harness's tasks would be spread across projects.

## Decision

- The harness's work lives in this repo's GitHub issues, filed with `agent-harness issues new` and checked by its live
  check, like any project's.
- This repo has its own `agent-harness.config.ts` at its root: its project layer. Nothing in `src/` reads it; the tests
  use their own fixtures (decision 0002).
- In this repo the commands run from `src/`, which Node runs as TypeScript (decision 0005), and CI calls this repo's
  own reusable workflows by path.
- **Bootstrap:** until the issues part works, issues here are filed by hand in exactly the format the part will check,
  so the first live check passes without rewrites.

## Consequences

- A change to the issues part is used on this repo before any project installs it.
- Work on the harness that a project's issue tracks today moves here once this repo is on GitHub; the project's issue
  keeps a link.
