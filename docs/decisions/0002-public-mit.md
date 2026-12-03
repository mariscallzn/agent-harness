# 0002. Public, under the MIT license

- **Status:** accepted (owner, 2026-12-02)

## Context

Projects install the harness from GitHub (decision 0003). Each machine that installs a project's packages downloads it:
the owner's Mac, GitHub Actions on every PR, and EAS on every app build. A private repo would need a GitHub token in
each project's Actions secrets and EAS secrets, set up again for every project and whenever the token expires; a
missing token fails the install with an unclear error.

## Decision

The repo is public, under the MIT license.

## Consequences

- Every project installs it with no token.
- Anyone can read it. Nothing secret or specific to a business goes in it: tests and examples use made-up data, and
  each project's own rules, labels and names stay in that project's config.
