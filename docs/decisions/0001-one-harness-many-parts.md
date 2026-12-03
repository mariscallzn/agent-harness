# 0001. One harness, many parts, and a rule for what joins

- **Status:** accepted (owner, 2026-12-02)
- **Asked in:** the shared-base issue in kesi-split (https://github.com/mariscallzn/kesi-split/issues/1241), under its issue-tool umbrella (https://github.com/mariscallzn/kesi-split/issues/1238)

## Context

The owner wants agents to write code safely in every project he runs. Two projects already hold harness pieces:
keepsyear-agent (issues, file kinds, a commit guard, a write guard) and kesi-split (agent hooks, an instruction-file
check, a lint ratchet, and checks tied to its stack). Some of these would work in any repo; others only make sense for
one stack.

## Decision

One repo, `agent-harness`, holds every part that works in any repo. Each part lives in `src/parts/<part>/`; code two
parts share lives in `src/core/`. It starts with one part, **issues**, taken from keepsyear-agent.

**A part joins only when a second project needs it.** Until then it stays in the project that has it. The parts that
could join, as of this date: agent hooks (bash and write guards, with each project's rules plugged in), git guards, the
instruction-file check, and the known-debt ratchet.

**What never joins:** checks tied to one project's stack (kesi-split's ESLint architecture rules, its Supabase database
gate, its OTA release tools, its design-system checks). They may plug into the harness's hooks and ratchet.

## Consequences

- Shared code has one home (`src/core/`), so no part copies another's.
- One version covers every part. A project turns on the parts it uses in its config; a part missing there is off.
- The repo can't grow on a guess: each new part needs two projects asking for it.
