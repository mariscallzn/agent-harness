# Agent instructions: agent-harness

agent-harness is the owner's shared set of checks and commands that keep AI agents working safely and consistently in
any of his repos. It starts with one part, **issues**: one checked way to file and keep GitHub issues. Projects install
it and add their own config on top.

Where the work stands is in this repo's GitHub issues, under the
[issues-part umbrella](https://github.com/mariscallzn/agent-harness/issues/1): not in this file, which would go stale.

## Where each fact lives

Every fact has one home. Elsewhere, link to it; never restate it.

| Fact | Its one home |
| --- | --- |
| What the harness is, its shape, and why | `docs/decisions/`, one numbered file per decision |
| What each part does: its config, rules and commands | `docs/parts/<part>.md`, one file per part; code follows it |
| How to work in this repo: layout, principles, flow | This file |
| How a project installs and configures it | `README.md` |
| A project's kinds, labels, limits and names | That project's `agent-harness.config.ts`, never this repo |
| Tasks | This repo's GitHub issues, filed with the harness itself (decision 0006) |

## Decisions

- Read every file in `docs/decisions/` before a change to the harness's shape, and the part's file in `docs/parts/`
  before a change to that part. Both are binding; where code and a part's file disagree, the file wins.
- A new decision is a new numbered file, dated (owner, YYYY-MM-DD) and accepted by the owner. An accepted decision is
  never edited: a new one supersedes it and says which.

## Layout

The layers and what each may import are decision 0008; `tests/architecture.test.ts` holds them.

| Path | What goes there |
| --- | --- |
| `src/core/<layer>/` | Code two or more parts share, in the same layers as a part |
| `src/parts/<part>/<layer>/` | One part (decision 0001), in four layers: `domain/`, `ports/`, `use-cases/`, `adapters/` |
| `src/cli/` | The `agent-harness` command: the composition root (decisions 0004 and 0008) |
| `tests/` | One test file per source file, at the same path under `tests/`, except a file that only declares types (a port, or a domain file with no runtime code); plus `tests/architecture.test.ts` and its rules in `tests/architecture/` |
| `dist/` | Compiled JavaScript, made by `npm run build`, never edited by hand (decision 0003) |
| `.github/workflows/` | This repo's CI, and the reusable workflows projects call (decision 0004) |
| `agent-harness.config.ts` | This repo's own issues config, its project layer (decision 0006); nothing in `src/` reads it |
| `.github/ISSUE_TEMPLATE/` | This repo's issue forms, made by `npm run issues:forms`, never edited by hand |

Code moves to `src/core/` only when a second part needs it.

## Principles (owner, 2026-12-01)

Purity over speed. Each principle names the check that holds it: a rule in `tests/architecture/`, which
`tests/architecture.test.ts` runs inside `npm test`, or the PR review where no automatic check can.

- **Single responsibility:** one file, one job; functions of 60 lines at most. Checked by `function-length.ts`; one
  job per file is held in review.
- **Open/closed:** data drives code. A new kind of issue or label is a project's config entry; a new rule is added to
  a list, not by editing what runs the list. No automatic check: held in review.
- **Dependency rule (Clean Architecture):** dependencies point inward, layer by layer, as decision 0008 states.
  Checked by `layers.ts`.
- **DRY:** every fact and rule has one home; pointers, not copies, in code and docs. No automatic check: held in
  review.
- **KISS:** plain functions and composition, no classes (decision 0008), no `utils` or `helpers` files, no
  abstraction before a second use. Checked by `classes.ts` and `names.ts` (generic names); no early abstraction is
  held in review.
- **Consistency:** the same pattern everywhere. A new file follows the files of its kind. Checked by `names.ts`
  (lower-case words joined by dashes) and `test-per-file.ts` (each source file's test at its mirror path); the rest
  is held in review.
- **Nothing project-specific:** no project's names, labels or data outside test fixtures (decision 0002). No
  automatic check: held in review.

## How work flows

- Issue → branch → PR. Never commit to `main`; the owner approves every merge.
- `npm run check`, `npm run format:check` and `npm test` pass before a PR is ready.
- **What agents decide, and what they ask (owner, 2026-12-03).** Agents decide wording themselves: label and family
  descriptions, issue-form names and help texts, and the phrasing of messages and findings. They list each one in the
  PR under a heading **Wording decided**, so the owner can change any at review; once merged, the wording's home is the
  spec or the code where it landed, not that list. For anything else the spec or the issue doesn't settle (behaviour,
  safety, structure, a config field's shape or whether it's required, a rule, or what a project must configure), they
  stop and ask the owner.
- The owner doesn't open GitHub: he works through conversations with Claude. Write every issue and PR so someone with
  no access to any chat can pick it up, and when reporting to him, name each issue or PR in plain English with a link,
  never by its number alone.
