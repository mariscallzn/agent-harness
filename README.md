# agent-harness

Checks and commands that keep AI agents working safely and consistently in any repo. The first part, **issues**, gives
a project one checked way to file and keep its GitHub issues, so agents can work unattended without making a mess.

What the issues part does is in [`docs/parts/issues.md`](docs/parts/issues.md); why the harness is shaped as it is, in
[`docs/decisions/`](docs/decisions/). MIT licensed: see [`LICENSE`](LICENSE).

## Install

A project needs Node 24 or later and the [GitHub CLI](https://cli.github.com/) (`gh`), logged in. Its
`package.json` says `"type": "module"`: with `"commonjs"`, which `npm init` may write, Node can't load the config file.

1. **Depend on a tag** (decision 0003):

   ```sh
   npm install --save-dev "github:mariscallzn/agent-harness#v0.3.0"
   ```

2. **Write `agent-harness.config.ts`** at the project's root, starting from the house preset (spec §6): the kinds,
   labels, checklists, claims and limits every repo shares. A project gives its areas, and may add its own kinds,
   protected labels and known-debt file:

   ```ts
   import { housePreset, type Config } from "agent-harness";

   const config: Config = {
     issues: housePreset({
       areas: [
         { value: "app", about: "The app" },
         { value: "docs", about: "The documentation" },
       ],
       protectedLabels: ["dependencies"], // optional: labels automation sets
     }),
   };
   export default config;
   ```

   The preset's findings quote its rules by a link to section 6 of the spec at the installed tag. A project not on
   the preset writes every field of spec §1 itself, with its own rules file.

3. **Name the commands** in `package.json`, so agents run the same ones in every repo (decision 0004):

   ```json
   {
     "scripts": {
       "issue:new": "agent-harness issues new",
       "issues:check": "agent-harness issues check",
       "issues:forms": "agent-harness issues forms",
       "issues:tree": "agent-harness issues tree",
       "labels:sync": "agent-harness issues labels-sync"
     }
   }
   ```

   Run `agent-harness issues labels-sync --dry-run` to see how GitHub's labels would change, then without
   `--dry-run` to apply it. Run `agent-harness issues forms` and commit the forms it writes. Add
   `agent-harness issues check` to the project's own verify step: it needs no network.

4. **Record the known debt** of the issues the project already has, once, with the owner's go:
   `agent-harness issues check --live --record-debt` writes `.github/issues-known-debt.json` (or the preset's
   `knownDebt` path) from today's findings, and refuses when the file exists. Commit it. A listed finding is reported,
   not failed; once fixed, its entry fails the run until it is removed, so the list only shrinks:

   ```json
   [
     { "issue": 12, "rule": "sections" },
     { "issue": 15, "rule": "parent" }
   ]
   ```

5. **Run the live check in CI** with a short workflow that calls the harness's reusable one, at the same tag:

   ```yaml
   # .github/workflows/issues.yml
   name: issues
   on:
     issues:
       types: [opened, edited, reopened, labeled, unlabeled]
     schedule:
       - cron: "17 13 * * *"
     workflow_dispatch:
   permissions:
     contents: read
     issues: write
   concurrency:
     group: issues-${{ github.event.issue.number || 'daily' }}
   jobs:
     check:
       uses: mariscallzn/agent-harness/.github/workflows/issues-live.yml@v0.3.0
       with:
         issue: ${{ github.event.issue.number || 0 }}
   ```

   GitHub runs issue and scheduled workflows only from the default branch, so it starts once this is on `main`.

   This step is optional. In a private repo each run uses the account's GitHub Actions minutes, at least one per issue
   event. To spend none, leave the workflow out and run the same check on your own machine:
   `agent-harness issues check --live`, or with `--issue <n>` after changing one issue.
   Add `--dry-run` to print what breaks a rule without writing comments: try it first on a repo with many old issues.

## Commands

| Command                                                                                                                                   | What it does                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `agent-harness issues new <kind> --title … --parent <n> --<family> <value>… --<section>="…" --filed-by <who> [--owner-asked] [--dry-run]` | Creates an issue, refusing one that breaks a rule, repeats an open title or passes the filer's limit. Alone, it prints its flags. |
| `agent-harness issues check`                                                                                                              | The forms match the config and the rule sentences are written. Offline.                                                           |
| `agent-harness issues check --live [--issue <n>] [--record-debt] [--dry-run]`                                                             | Judges the open issues on GitHub and keeps one comment on each that breaks a rule; daily, also stale claims and due dates.        |
| `agent-harness issues forms`                                                                                                              | Writes the issue forms from the config.                                                                                           |
| `agent-harness issues tree [--since <YYYY-MM-DD>]`                                                                                        | Prints the open issues as a tree; since a day, only those created since, with their filer.                                        |
| `agent-harness issues labels-sync [--dry-run]`                                                                                            | Makes GitHub's labels match the config; protected labels are never touched.                                                       |

`labels-sync` deletes labels and `check --live` without `--dry-run` writes comments, so a project normally keeps
them for the owner and for CI (spec §4). `new`, `check`, `forms` and `tree` hold their own limits, so agents may run
them without asking.

## Upgrading

Change the tag in `package.json` and in the workflow's `uses:` line. A tag never moves. A change that breaks a
project's config or commands is a new major version from `1.0.0` on, and may be a minor version before it (decisions
0003 and 0009): read the release's notes before moving to a new `0.x`.
