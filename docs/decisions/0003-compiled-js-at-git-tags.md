# 0003. Projects install compiled JavaScript from a git tag

- **Status:** accepted (owner, 2026-12-02)

## Context

The source is TypeScript that Node runs directly (decision 0005). But Node refuses to run TypeScript from a folder
inside `node_modules`, which is where an installed package lives. So what a project installs must be JavaScript.

## Decision

- A project depends on a tag: `"agent-harness": "github:mariscallzn/agent-harness#v0.1.0"`. No npm registry.
- `npm run build` compiles `src/` to `dist/` (JavaScript plus `.d.ts` types). `dist/` is committed, and CI fails when it
  doesn't match what `npm run build` makes from `src/`.
- A release is a tag on `main`, named `vMAJOR.MINOR.PATCH`. A change that breaks a project's config or commands is a
  new major version.

Rejected: building on install (npm's `prepare` script). Every machine that installs would need the dev tools and
would build on every install, and a failed build shows up as a failed install.

## Consequences

- A project upgrades by changing the tag, and can't receive a change it didn't ask for.
- Every change to `src/` comes with its rebuilt `dist/` in the same commit.
