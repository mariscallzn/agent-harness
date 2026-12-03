/**
 * `agent-harness issues tree [--since <date>]` (spec §3, `tree`): the open issues as a tree, with their labels and rule
 * breaks; since a day, only the issues created since, each with its filer. Read-only.
 */
import type { IssuesConfig } from "../domain/config.ts";
import { MARKER } from "../domain/live-note.ts";
import type { Report } from "../domain/report.ts";
import { treeLines } from "../domain/tree.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";

export const showTree = (tracker: IssueTracker, config: IssuesConfig, since: Date | null): Report => ({
  ok: true,
  lines: treeLines(tracker.openIssues(MARKER), config, since),
});
