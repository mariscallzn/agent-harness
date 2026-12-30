/**
 * The issues part's commands, `agent-harness issues <action>` (spec §3): checks the config's `issues` section, reads
 * the action's arguments, wires the adapters into its use case and returns how it ends.
 */
import process from "node:process";
import { parseArgs } from "node:util";
import { systemClock } from "../parts/issues/adapters/clock.js";
import { githubTracker, runGh } from "../parts/issues/adapters/github.js";
import { nodeFiles } from "../parts/issues/adapters/node-files.js";
import { withProgress } from "../parts/issues/adapters/progress.js";
import { configProblems } from "../parts/issues/domain/config-problems.js";
import { draftFlags, draftFrom, usage } from "../parts/issues/domain/draft.js";
import { dayOf } from "../parts/issues/domain/section-format.js";
import { check } from "../parts/issues/use-cases/check.js";
import { checkLive } from "../parts/issues/use-cases/check-live.js";
import { newIssue } from "../parts/issues/use-cases/new-issue.js";
import { showTree } from "../parts/issues/use-cases/show-tree.js";
import { syncLabels } from "../parts/issues/use-cases/sync-labels.js";
import { writeForms } from "../parts/issues/use-cases/write-forms.js";
import { CONFIG_FILE } from "./config.js";
import { fromReport, misuse } from "./exit.js";
const HELP = [
    "Usage: agent-harness issues <action>",
    "  new <kind> …                  create an issue; `agent-harness issues new` alone lists its flags",
    "  check                         the forms and rule sentences, offline",
    "  check --live [--issue <n>]    the open issues on GitHub; known debt is reported, not failed",
    "  check --live --dry-run        the same, writing no comment",
    "  check --live --issue <n> --event  for CI, on an issue event: leaves alone an issue still being set up",
    "  check --live --record-debt    also write the known-debt file from today's findings, if there is none",
    "  forms                         write the issue forms from the config",
    "  tree [--since <YYYY-MM-DD>]   the open issues as a tree; --since: only those created since, with their filer",
    "  labels-sync [--dry-run]       make GitHub's labels match the config",
].join("\n");
const flagsOnly = (args, options) => parseArgs({ args, options, strict: true, allowPositionals: false }).values;
function newAction(args, config) {
    let draft;
    try {
        draft = draftFrom(parseArgs({ args, options: draftFlags(config), strict: true, allowPositionals: true }), config);
    }
    catch (err) {
        return misuse(err instanceof Error ? err.message : String(err), usage(config));
    }
    return fromReport(newIssue(draft, config, githubTracker(runGh), systemClock));
}
function checkAction(args, config, root) {
    const flags = flagsOnly(args, {
        live: { type: "boolean" },
        issue: { type: "string" },
        event: { type: "boolean" },
        "record-debt": { type: "boolean" },
        "dry-run": { type: "boolean" },
    });
    const recordDebt = flags["record-debt"] === true;
    const dryRun = flags["dry-run"] === true;
    const event = flags.event === true;
    if (!flags.live && (recordDebt || dryRun || event || flags.issue !== undefined))
        return misuse("--issue, --event, --record-debt and --dry-run need --live", HELP);
    if (!flags.live)
        return fromReport(check(config, nodeFiles(root)));
    const only = flags.issue === undefined ? null : Number(flags.issue);
    if (only !== null && !(Number.isInteger(only) && only > 0))
        return misuse("--issue takes an issue number", HELP);
    if (only !== null && recordDebt)
        return misuse("--record-debt records every open issue; leave out --issue", HELP);
    if (event && only === null)
        return misuse("--event needs --issue: the issue the event is about", HELP);
    if (dryRun && recordDebt)
        return misuse("--record-debt writes a file; leave out --dry-run", HELP);
    const run = { only, event, recordDebt, dryRun };
    const gh = withProgress(runGh, systemClock, (line) => process.stderr.write(`${line}\n`));
    return fromReport(checkLive(githubTracker(gh), nodeFiles(root), systemClock, config, run));
}
function treeAction(args, config) {
    const flags = flagsOnly(args, { since: { type: "string" } });
    const since = flags.since === undefined ? null : dayOf(String(flags.since));
    if (flags.since !== undefined && !since)
        return misuse("--since takes a day as YYYY-MM-DD", HELP);
    return fromReport(showTree(githubTracker(runGh), config, since));
}
const ACTIONS = {
    new: newAction,
    check: checkAction,
    forms: (args, config, root) => (flagsOnly(args, {}), fromReport(writeForms(config, nodeFiles(root)))),
    tree: treeAction,
    "labels-sync": (args, config) => {
        const flags = flagsOnly(args, { "dry-run": { type: "boolean" } });
        return fromReport(syncLabels(githubTracker(runGh), config, flags["dry-run"] === true));
    },
};
/** Runs `agent-harness issues <action> …` in the project at `root`. */
export function runIssues(args, config, root) {
    const [name, ...rest] = args;
    const action = name === undefined ? undefined : ACTIONS[name];
    if (!action)
        return misuse(name ? `no action "${name}"` : "name an action", HELP);
    if (!config.issues)
        return { code: 1, lines: [`the issues part is off: add an \`issues\` section to ${CONFIG_FILE}`] };
    const problems = configProblems(config.issues);
    if (problems.length)
        return { code: 1, lines: problems.map((p) => `${CONFIG_FILE}: issues.${p}`) };
    try {
        return action(rest, config.issues, root);
    }
    catch (err) {
        if (err instanceof TypeError && "code" in err && String(err.code).startsWith("ERR_PARSE_ARGS")) {
            return misuse(err.message, HELP);
        }
        throw err;
    }
}
