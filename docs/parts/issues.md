# The issues part: what it does

This is the one description of what the issues part does. Code and tests follow it. Where code and this file disagree,
this file wins: fix the code, or change this file first with the owner's go. Why the harness is shaped as it is lives
in [`docs/decisions/`](../decisions/); what each project chooses lives in that project's `agent-harness.config.ts`.

**Origin.** The part starts as the issue tool of keepsyear-agent (`harness/`, at commit `05c381b` of its `main`).
Each behaviour below is marked:

- **[kept]**: the Keepsyear tool does this today; port it as it is.
- **[changed]**: the Keepsyear tool does something close; change it as written here.
- **[new]**: the Keepsyear tool doesn't do this; build it.

## 1. What a project gives it

A project's `agent-harness.config.ts` has an `issues` section (decision 0004). The part reads nothing about a project
from anywhere else. The section holds:

| Field | What it is | |
| --- | --- | --- |
| `kinds` | Each kind of issue: an id, a name, a one-line description, and its sections (below) | [kept] |
| `kindFamily` | The label family whose values are the kinds (e.g. `type`): exactly one per issue | [kept] |
| `families` | The other label families: name, description, color, `one` or `some` per issue, and their values | [kept] |
| `labelSeparator` | What joins a family and a value into a label name: `":"` gives `status:ready`, `": "` gives `status: ready` | [new] |
| `parentKind` | The kind that groups the others (e.g. `umbrella`) | [kept] |
| `protectedLabels` | Labels outside the families that issues may carry and the label sync never changes or deletes (e.g. labels set by automation). A name may end in `*` to cover every label starting with what comes before it | [new] |
| `titlePrefix` | A pattern a title must not match (e.g. `Bug: x`, `[task] x`, `feat: x`) | [kept] |
| `rulesFile` and `sentences` | The project's own document that states its issue rules in words, and the sentence of it each finding quotes. A check fails when a quoted sentence is no longer in that file | [kept] |
| `forms` | The folder of generated issue forms and the comment that opens each | [kept] |
| `claim` | The status value that marks an issue as taken (e.g. `in-progress`), and after how many hours without activity a claim counts as stale | [new] |
| `triage` | The status value an agent's own issue gets (e.g. `needs-refinement`) | [new] |
| `limits` | How many issues one filer may create in a window of hours (e.g. 10 in 12) | [new] |

**Sections.** Each section of a kind has an id, a label (its `### <label>` heading), a one-line description, whether
it's required, and optionally:

- `start`: text the form prefills, which doesn't count as filled. [kept]
- `items`: the section must be a checklist, every line a `- [ ] ` or `- [x] ` item. With a pattern, each item's text
  must match it. This is how a project requires, for example, EARS acceptance criteria on code issues. [new]
- `date`: the section holds one date, `YYYY-MM-DD`, and the daily run warns when it's this many days away or past. This
  is how a project gives a kind a due date. [new]

**The config is checked** before any command runs: unique ids, a parent kind that exists, label names and colors
GitHub accepts, descriptions of 100 characters or fewer, every kind requiring at least one section, patterns that
compile, and the `claim` and `triage` values present in the status family. A problem names the field and how to fix
it. [kept, extended for the new fields]

## 2. The rules every issue keeps

An issue is judged from its title, body, labels and parent. Each rule is a function in a list; a new rule is added to
the list. Every finding says what's wrong, quotes the project's rule sentence, and says how to fix it. [kept]

1. **Labels:** exactly one label from each `one` family and one or more from each `some` family. A missing label is
   marked *missing* (still to add), as opposed to *wrong*. [kept]
2. **No stray labels:** every label belongs to a family or is protected. [changed: protected labels are allowed]
3. **Sections:** every required section of the issue's kind is filled. `_No response_` and the prefilled `start` text
   count as empty. [kept]
4. **Section format:** an `items` section is a checklist whose items match the pattern; a `date` section holds one
   valid date. [new]
5. **Parent:** every issue but one of the parent kind has exactly one parent, and it's of the parent kind; one of the
   parent kind has no parent. A missing parent is *missing*. [kept]
6. **Title:** no title matches `titlePrefix`. [kept]
7. **No secrets:** no title, body or comment the tool writes holds something shaped like a card number (13 to 19 digits
   passing the Luhn check), a private key block, or a token in a known format (for example GitHub, Slack, AWS, Stripe,
   OpenAI and Anthropic keys, or a JSON web token). The patterns live in one list in `src/core/`. [new]

**The body format** is the one GitHub's issue forms write: one `### <label>` section per box, in the kind's order, and
`_No response_` for an empty box. Text before the first heading is ignored. The tool writes this format and reads it
back, so an issue reads the same whether a person or the tool made it. [kept]

## 3. Commands

Every command is `agent-harness issues <action>` (decision 0004). Every GitHub call goes through REST, because some
Claude sessions can't reach GitHub's GraphQL API. [kept]

### `new <kind>`: the only way agents create issues

`agent-harness issues new <kind> --title "…" --parent <number> --<family> <value>… --<section>="…" [--filed-by <who>]
[--owner-asked] [--dry-run]`

1. Reads the arguments into a draft: the kind's label, one label per value given, and the body rendered from the
   sections. A section the kind doesn't have, a missing title or a bad parent number is refused with the usage text,
   which is made from the config so it lists the real kinds, sections and labels. [kept]
2. Judges the draft by every rule, taking the parent to be of the parent kind until it's looked up. Any finding
   refuses the issue, and nothing is sent. [kept]
3. **Marks the filer.** `--filed-by` names who files it, as a value of the project's `who` family; the tool adds a
   last line to the body, `Filed by <who> with agent-harness, <date>`. Unless `--owner-asked` says the owner asked for
   this issue, an agent's issue gets the `triage` status in place of the one given. [new]
4. **Looks for a duplicate.** If an open issue's title matches the new one (same words, ignoring case and
   punctuation), the tool comments on that issue with the new text and prints its number and link instead of
   creating. [new]
5. **Keeps the limit.** If this filer's line already appears on as many issues as `limits` allows within its window,
   the tool refuses and says when the window frees up. Counted from GitHub, so it holds across sessions and machines.
   [new]
6. `--dry-run` prints the title, labels, parent and body, the duplicate it would comment on, and the count against the
   limit, then stops. It calls GitHub only to read. [changed: also shows the duplicate and the limit]
7. Otherwise it looks up the parent, judges again with the parent's real kind, and creates the issue with its labels
   and its parent in one call. GitHub may silently drop a label or a parent, so the tool reads the issue back and
   fails if either is missing. [kept]
8. Prints the new issue's number and link. [kept]

### `check`: offline, inside each project's verify

The config is sound; every committed form is exactly what `forms` generates; no extra file sits in the forms folder;
every quoted rule sentence is still in the rules file. No GitHub call. [kept, plus the config checks above]

### `check --live`: the open issues on GitHub, in CI

Runs on each issue event for that issue, and once a day for every open issue. Closed issues are never judged. [kept]

- Keeps **one comment** on each issue that breaks a rule, found by a marker on its first line, and edits it as the
  issue changes; when the issue keeps every rule, the comment says so. [kept]
- On an issue event, an issue with no comment yet whose only findings are *missing* is left alone, so an issue being
  set up isn't nagged. The daily run reports those too. [kept]
- **Known debt:** a project may keep a file listing findings that existed when it adopted the harness, by issue and
  rule. A listed finding is reported, not failed. A listed finding that no longer occurs must be removed from the
  file, so the list only shrinks. [new]
- The daily run also reports:
  - labels on GitHub that differ from the config, as the changes the label sync would make; [kept]
  - an issue with the `claim` status and no activity for longer than the claim's hours: a likely abandoned claim; [new]
  - an issue with a `date` section due within its warning days, or past due. [new]
- The CI job fails when an issue breaks a rule outside the known debt. [kept, with known debt]

### `forms`

Writes one issue form per kind into the forms folder (each box a text area, the kind's label applied, required boxes
marked) and a config turning blank issues off. It writes only files that changed. The forms are committed because
GitHub reads them only from the repo; a person never edits one by hand. [kept]

### `tree [--since <date>]`

Prints the open issues as a tree: each issue of the parent kind with the issues under it, then the issues under no
open parent. Each line shows the issue's labels by family and how many rules it breaks. With `--since`, only issues
created on or after that date, each with its filer: the morning view of what agents filed overnight. Read-only.
[kept, `--since` new]

### `labels-sync [--dry-run]`

Makes GitHub's labels match the config: creates missing labels, edits ones whose color or description differ, and
deletes every other label **except protected ones**. `--dry-run` prints the plan. It deletes labels, so each project's
agent permissions make it ask the owner first. [changed: protected labels]

## 4. Who may run what

The harness doesn't decide a project's permissions; it makes the safe split possible. `new`, `check`, `forms` and
`tree` hold their own limits, so a project can let agents run them without asking. `labels-sync` deletes, and
`check --live` writes comments, so a project normally keeps those for the owner and for CI. A project that wants the
tool to be the only way in also blocks raw `gh issue` and `gh label` writes in its own agent hooks.

## 5. The harness's own issues

The harness repo files and checks its own issues with this part (decision 0006). Its own `agent-harness.config.ts` sits
at its root and is its project layer like any other; nothing in `src/` reads it, and the tests use their own fixtures.

## 6. Open questions for the owner

1. **The limit's window.** "10 issues per session" is counted as 10 per filer within 12 hours, because a session
   leaves no trace the tool can count on GitHub. Keep 12 hours, or another window?
2. **The harness repo's own kinds and labels.** Proposed: the same as kesi-split's (umbrella, feature, bug, tech-debt,
   chore, decision, spike; priority, status, who), with areas `core`, `issues`, `cli`, `ci`, `docs`; no obligations.
