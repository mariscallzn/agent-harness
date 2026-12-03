/**
 * `agent-harness issues tree [--since <date>]` (spec §3, `tree`): the open issues as a tree, with their labels and rule
 * breaks; since a day, only the issues created since, each with its filer. Read-only.
 */
import type { IssuesConfig } from "../domain/config.ts";
import type { Report } from "../domain/report.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";
export declare const showTree: (tracker: IssueTracker, config: IssuesConfig, since: Date | null) => Report;
