# The issues part: what it does

This is the one description of what the issues part does. Code and tests follow it. Where code and this file disagree,
this file wins: fix the code, or change this file first with the owner's go. Why the harness is shaped as it is lives
in [`docs/decisions/`](../decisions/); what each project chooses lives in that project's `agent-harness.config.ts`. The
issue conventions every repo shares are the house preset, in section 6 of this file (decision 0007).

**Origin.** The part starts as the issue tool of keepsyear-agent (`harness/`, at commit `05c381b` of its `main`).
Each behaviour below is marked:

- **[kept]**: the Keepsyear tool does this today; port it as it is.
- **[changed]**: the Keepsyear tool does something close; change it as written here.
- **[new]**: the Keepsyear tool doesn't do this; build it.

## 1. What a project gives it

A project's `agent-harness.config.ts` has an `issues` section (decision 0004). The part reads nothing about a project
from anywhere else. A project normally starts from the house preset (section 6) and adds only its own: its areas, and
any extra kind. The section holds:

| Field | What it is | |
| --- | --- | --- |
| `kinds` | Each kind of issue: an id, a name, a one-line description, and its sections (below) | [kept] |
| `kindFamily` | The label family whose values are the kinds (e.g. `type`): exactly one per issue | [kept] |
| `families` | The other label families: name, description, color, `one` or `some` per issue, and their values | [kept] |
| `labelSeparator` | What joins a family and a value into a label name: `":"` gives `status:ready`, `": "` gives `status: ready`. Default `":"` | [new] |
| `parentKind` | The kind that groups the others (e.g. `umbrella`) | [kept] |
| `protectedLabels` | Labels outside the families that issues may carry and the label sync never changes or deletes (e.g. labels set by automation). A name may end in `*` to cover every label starting with what comes before it | [new] |
| `titlePrefix` | A pattern a title must not match (e.g. `Bug: x`, `[task] x`, `feat: x`) | [kept] |
| `rulesFile` and `sentences` | The project's own document that states its issue rules in words, and the sentence of it each finding quotes: one each for `labels`, `sections`, `sectionFormat`, `parent`, `title`, `secrets` and `forms`. A check fails when a quoted sentence is no longer in that file. A project on the house preset gives neither: the preset's rules are section 6 of this file, and its `rulesFile` is a link to that section, whose sentences the harness's own tests hold, so the offline check leaves a link alone (owner, 2026-12-03) | [kept; `sectionFormat`, `secrets` and the link new] |
| `forms` | The folder of generated issue forms and the comment that opens each | [kept] |
| `claim` | The status value that marks an issue as taken, and after how many hours without activity a claim counts as stale: `{ value, staleHours }`, e.g. `{ value: "in-progress", staleHours: 24 }` | [new] |
| `triage` | The status value an agent's own issue gets (e.g. `needs-refinement`) | [new] |
| `limits` | How many issues one filer may create on its own in a window of hours: `{ issues, hours }`, e.g. `{ issues: 10, hours: 12 }` | [new] |
| `knownDebt` | The path of the project's known-debt file (section 3, `check --live`). Default `.github/issues-known-debt.json` | [new] |

`claim`, `triage` and `limits` are required (owner, 2026-12-03).

**Sections.** Each section of a kind has an id, a label (its `### <label>` heading), a one-line description, whether
it's required, and optionally:

- `start`: text the form prefills, which doesn't count as filled. [kept]
- `items`: the section must be a checklist, every non-empty line a `- [ ] ` or `- [x] ` item. Given as `true`, or as
  `{ pattern }` with a `RegExp` that each item's text (after the box) must match. This is how a project requires, for
  example, EARS acceptance criteria on code issues. [new]
- `date`: given as `{ warnDays }`. The section holds one date, `YYYY-MM-DD`, and the daily run warns when it's
  `warnDays` days away or fewer, or past. This is how a project gives a kind a due date. [new]

**The config is checked** before any command runs: unique ids, a parent kind that exists, label names and colors
GitHub accepts, descriptions of 100 characters or fewer, every kind requiring at least one section, patterns that
compile, a `status` family holding the `claim` and `triage` values, and a `who` family, whose values `--filed-by`
names (owner, 2026-12-03). A problem names the field and how to fix
it. [kept, extended for the new fields]

## 2. The rules every issue keeps

An issue is judged from its title, body, labels and parent. Each rule is a function in a list; a new rule is added to
the list. Every finding says what's wrong, quotes the project's rule sentence, and says how to fix it. [kept]

Each rule has an id, used in findings and in the known-debt file: `labels`, `stray-labels`, `sections`,
`section-format`, `parent`, `title`, `secrets`, in the order below.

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
   passing the Luhn check, spaces or dashes between them allowed; a `YYYY-MM-DD` date is never part of one), a private
   key block, or a token in a known format. The patterns, in one list in the part's domain: `-----BEGIN … PRIVATE
   KEY-----` and `-----BEGIN PGP PRIVATE KEY BLOCK-----`; GitHub `gh[pousr]_` followed by
   36 or more letters or digits, and `github_pat_` followed by 22 or more; Slack `xox[abprs]-`; AWS `AKIA` followed by
   16 capitals or digits; Stripe `sk_live_`, `sk_test_`, `rk_live_`, `rk_test_`; OpenAI and Anthropic `sk-` followed
   by 20 or more, at least one of them a digit; a JSON web token (`eyJ`, then three dot-separated parts). An account number can't be told from other
   numbers, so the rule in words (section 6) covers it. The dates, the PGP block and the digit after `sk-` are the
   owner's (owner, 2026-12-03). [new]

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
3. **Marks the filer.** `--filed-by` is required and names who files it, as a value of the project's `who` family.
   The tool adds one last line to the body: `Filed by <who> with agent-harness, on its own.`, or with
   `--owner-asked`, `Filed by <who> with agent-harness, asked by the owner.` Without `--owner-asked`, the issue gets
   the `triage` status in place of any given, so `--status` may be left out: step 2 judges the draft with the triage
   status already set (owner, 2026-12-03). [new]
4. **Looks for a duplicate.** Titles are compared after lower-casing, replacing every character that isn't a letter or
   a digit with a space, and collapsing spaces. If an open issue's title then equals the new one, the tool comments on
   that issue with the new issue's body, prints its number and link, and creates nothing. [new]
5. **Keeps the limit.** It counts the issues created within the window (by their creation time) whose last line is
   this filer's `on its own.` line. If that count already equals `limits`, the tool refuses. Its message says when the window frees up and
   tells the agent to list what it would have filed in a comment on the issue it holds, so nothing is lost. Counted
   from GitHub, so it holds across sessions and machines. An issue filed with `--owner-asked` is never refused by the
   limit. [new]
6. `--dry-run` prints the title, labels, parent and body, the duplicate it would comment on, and the count against the
   limit, then stops. It calls GitHub only to read. [changed: also shows the duplicate and the limit]
7. Otherwise it looks up the parent, judges again with the parent's real kind, and creates the issue with its labels
   and its parent in one call. GitHub may silently drop a label or a parent, so the tool reads the issue back and
   fails if either is missing. [kept]
8. Prints the new issue's number and link. [kept]

### `check`: offline, inside each project's verify

The config is sound; every committed form is exactly what `forms` generates; no extra file sits in the forms folder;
every quoted rule sentence is still in the rules file. No GitHub call. [kept, plus the config checks above]

### `check --live`: the open issues on GitHub, in CI or by hand

In CI, runs on each issue event for that issue, and once a day for every open issue. By hand, `--issue <n>` judges one
issue, and no `--issue` every open one, as the daily run does; that uses no GitHub Actions minutes. Closed issues are
never judged. [kept]

- `--issue <n>` reads only that issue, its comments and its parent. When it's closed or doesn't exist, the run says so
  and fails; the reusable workflow skips an event on a closed issue. [new]
- A run over every open issue reads the repo's comments in pages, not issue by issue. While the live check runs, it
  prints how many GitHub calls are done, at least every 10 seconds. [new]
- Keeps **one comment** on each issue that breaks a rule, found by a marker on its first line, and edits it as the
  issue changes; when the issue keeps every rule, the comment says so. [kept]
- On an issue event, which the reusable workflow marks with `--event` (it needs `--issue`), an issue with no comment
  yet whose only findings are *missing* is left alone, so an issue being set up isn't nagged. The daily run, and a run
  by hand with `--issue`, report those too. [kept, `--event` new]
- `--dry-run` prints the same findings, ends with the same exit code and writes nothing, and says how many comments a
  real run would add or edit. It can't be joined with `--record-debt`, which writes a file. [new]
- **Known debt:** a project may keep a file, at `knownDebt`, listing findings that existed when it adopted the
  harness: a JSON array of `{ "issue": <number>, "rule": "<rule id>" }`, sorted by issue then rule. A listed finding
  is reported, not failed. A listed finding that no longer occurs fails the run, with the fix "remove this entry", so
  the list only shrinks. `check --live --record-debt` writes the file from today's findings, and only when the file
  doesn't exist yet. It writes a file in the repo, so the project keeps it for the owner. [new]
- The daily run also reports:
  - labels on GitHub that differ from the config, as the changes the label sync would make; [kept]
  - an issue with the `claim` status and no activity for longer than the claim's hours: a likely abandoned claim.
    Activity is the latest of: the event that added the claim status, and any comment that isn't the check's own;
    [new]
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
`check --live` without `--dry-run` writes comments, so a project normally keeps those for the owner and for
CI. A project that wants the tool to be the only way in also blocks raw `gh issue` and `gh label` writes in its own
agent hooks.

## 5. The harness's own issues

The harness repo files and checks its own issues with this part (decision 0006). Its own `agent-harness.config.ts` sits
at its root and is its project layer like any other; nothing in `src/` reads it, and the tests use their own fixtures.
It uses the house preset as is, with the areas `core`, `issues`, `cli`, `ci` and `docs` (owner, 2026-12-02).

## 6. The house preset

The issue conventions every repo of the owner's shares (decision 0007), shipped as data in the issues part. A project
uses it as is and adds its `area` family and any extra kind; a change here reaches every repo that updates the harness.
Each finding the preset's rules raise quotes this section, by link to the harness's tagged version. [new]

**How a project uses it.** The harness exports `housePreset`. A project's config sets
`issues: housePreset({ areas, kinds, protectedLabels, knownDebt })`: `areas` is required (each `{ value, about }`),
the rest optional. Extra `kinds` join the preset's (a project's own kind, such as kesi-split's obligation). The
preset sets every other field of section 1, its rules file being this section, quoted at the installed tag.

**Rules, in words:**

- Every issue has exactly one type, priority, status and who label, and one or more area labels.
- Every required section of the issue's type is filled.
- Every issue but an umbrella has exactly one parent, and the parent is an umbrella.
- No title starts with a prefix: the type is a label.
- Every issue carries its context: the owner works through conversations with Claude and doesn't open GitHub, so an
  issue must make sense to someone with no access to any chat.
- Code issues state a user story and acceptance criteria in EARS; every other issue has a definition of done.
- No issue holds a card number, an account number or a key.
- The issue forms are generated by agent-harness; no one edits one by hand.

**Label style:** family and value joined by `": "`: `type: bug`, `status: ready`.

**Families:**

| Family | Description | Per issue | Color | Values |
| --- | --- | --- | --- | --- |
| `type` | What sort of issue it is | one | `5319e7` | the kinds below |
| `priority` | How soon it should be done | one | `d93f0b` | `P0` now: broken or blocking · `P1` next · `P2` soon · `P3` someday |
| `status` | Where the work stands | one | `fbca04` | `needs-refinement` waits for the owner's answers · `ready` can start · `in-progress` claimed · `blocked` waits on another issue or something outside |
| `who` | Who works on it | one | `1d76db` | `owner` (the owner) · `claude` (a Claude Code session) · `agy` (Antigravity: research only, never code) · `phone-agent` (with the owner's approval) |
| `area` | Which part of the project it touches | one or more | `0e8a16` | the project's own |

The descriptions, and the kinds' form names below, are the owner's (owner, 2026-12-03).

**Label descriptions:** each label's description is its value's text above, or for a `type` label its kind's "What it
is" below; each is under 100 characters. A project gives each of its areas its own description.

**Claims and limits:** `in-progress` marks a claim, stale after 24 hours without activity; an agent's own issue gets
`needs-refinement`; 10 issues per filer on its own in 12 hours.

**Kinds and their sections** (* required). The parent kind is `umbrella`.

| Kind | Form name | What it is | Sections |
| --- | --- | --- | --- |
| `umbrella` | Umbrella | Groups the issues of one outcome | Goal\*, Definition of done\*, Context\* |
| `feature` | Feature | A new capability | User story\*, Acceptance criteria\*, Context\*, Notes |
| `bug` | Bug | Something that worked, or should, and doesn't | User story\*, What happens\*, Steps to reproduce\*, Acceptance criteria\*, Context\*, Where to look |
| `tech-debt` | Tech debt | Works, but breaks a rule or carries risk; no change users see | User story\*, Acceptance criteria\*, Context\*, Where to look |
| `chore` | Chore | Upkeep, tooling or housekeeping | What\*, Definition of done\*, Context\* |
| `decision` | Decision | A call that is the owner's | Question\*, Options\*, Recommendation, Decision, Definition of done\* |
| `spike` | Spike | A question to answer from research before deciding or building | Question\*, Where the findings go\*, Definition of done\*, Context\* |

**Each section's id and description**, the description being the form's help text. The id is the label in lower
case with dashes.

| Section | Description |
| --- | --- |
| Goal | The outcome this umbrella's issues add up to. |
| What | The change to make, and where. |
| Question | The question in one line, and why it came up. |
| User story | As a ‹role›, I want ‹capability›, so that ‹benefit›. |
| What happens | What you saw, with the exact error or output. |
| Steps to reproduce | The smallest steps that show it, numbered. |
| Acceptance criteria | A checklist of EARS requirements: The / When / While / If / Where … shall … |
| Options | Each option with what it costs and what it gives. |
| Recommendation | The option an agent would pick, and why. |
| Decision | The owner's answer, dated (owner, YYYY-MM-DD). |
| Where the findings go | The repo file that will hold what's found; not the comments. |
| Definition of done | A checklist: each item an outcome someone can check, naming its proof. |
| Context | Why this exists and what a newcomer needs: links, related issues, what was tried. |
| Where to look | Files, lines, logs or queries that point at the cause. |
| Notes | Anything else worth knowing. |

**Checklist sections:** Acceptance criteria and Definition of done are `items` sections whose form starts with
`- [ ] `. Acceptance criteria's pattern: each item starts with *The*, *When*, *While*, *If* or *Where* and contains the
word *shall*: `/^(The|When|While|If|Where)\b.*\bshall\b/`.

**The rest of section 1:** `labelSeparator` `": "`; `parentKind` `umbrella`; `titlePrefix`
`/^\s*(?:\[[^\]]*\]|[A-Za-z][\w-]*(?:\([^)]*\))?:)\s/` (`Bug: x`, `[task] x`, `feat(x): y`); `forms` in
`.github/ISSUE_TEMPLATE/`, each opening with `# Generated by agent-harness from the house preset; don't edit it.`;
`claim`, `triage` and `limits` as under "Claims and limits" above. No date section and no protected label: those are
a project's own.

- **User story:** "As a ‹role›, I want ‹capability›, so that ‹benefit›."
- **Acceptance criteria:** a checklist; each item an EARS requirement, starting with *The*, *When*, *While*, *If* or
  *Where* and containing *shall*: "When ‹trigger›, the ‹system› shall ‹response›."
- **Definition of done:** a checklist; each item an outcome someone can check, naming its proof (a receipt, a link, a
  merged PR, a file).
- **Context:** why the issue exists and what a newcomer needs (links, related issues, what was tried), enough that no
  chat is needed.
- **Where the findings go:** the repo file that will hold what's found; not the comments.
