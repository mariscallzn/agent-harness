# 0009. Before 1.0.0, a minor version may break a project

- **Status:** accepted (owner, 2026-12-03)
- **Supersedes:** part of [decision 0003](0003-compiled-js-at-git-tags.md): its rule that a change breaking a project's
  config or commands is a new major version now holds from `1.0.0` on.

## Context

Decision 0003 makes any change that breaks a project's config or commands a new major version. `v0.2.0` breaks
`v0.1.0`'s: `new` requires `--filed-by`, and the config requires `claim`, `triage` and `limits`. No project has
installed `v0.1.0` (kesi-split's install waits on `v0.2.0`), and the harness's shape is still settling, so a major
version for each such change would reach `v5.0.0` before any project depends on it.

## Decision

- Before `1.0.0`, a minor version (`0.x.0`) may break a project's config or commands.
- From `1.0.0` on, decision 0003's rule holds: a breaking change is a new major version.
- The release that follows `v0.1.0` stays `v0.2.0`.

## Consequences

- A project on a `0.x` tag reads a new release's notes before moving to it; the README says so.
- The harness goes to `1.0.0` when the owner judges its config and commands settled.
