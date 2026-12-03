/**
 * `agent-harness issues labels-sync [--dry-run]` (spec §3, `labels-sync`): makes GitHub's labels match the config,
 * never touching protected ones. It deletes labels, so projects keep it for the owner. `--dry-run` prints the plan.
 */
import type { IssuesConfig } from "../domain/config.ts";
import type { Report } from "../domain/report.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";
export declare function syncLabels(tracker: IssueTracker, config: IssuesConfig, dryRun: boolean): Report;
