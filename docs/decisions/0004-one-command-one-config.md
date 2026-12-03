# 0004. One command and one config file per project

- **Status:** accepted (owner, 2026-12-02)

## Decision

- **One command,** `agent-harness`, with a part and an action: `agent-harness issues new task …`,
  `agent-harness issues check`. A project names them in its npm scripts (`"issue:new": "agent-harness issues new"`) so
  agents run the same command in every repo.
- **One config file per project,** `agent-harness.config.ts` at the project's root, with one section per part it
  turns on. Its types come from the harness. It sits outside `node_modules`, so a project on Node 24 or later runs it
  as is.
- **CI:** the harness ships reusable GitHub workflows; a project keeps a short workflow file that calls them, so the
  steps have one home.
- **Agent hooks** (when that part joins): a project's `.claude/settings.json` calls `agent-harness hooks …`.

## Consequences

- Everything a project decides (its kinds of issue, labels, protected labels, limits) is in one file it owns; the
  harness holds no project's data.
- A project needs Node 24 or later.
