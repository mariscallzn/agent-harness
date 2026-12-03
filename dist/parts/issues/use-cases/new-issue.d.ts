/**
 * `agent-harness issues new <kind>` (spec §3, `new`): the only way agents create issues. Judges the draft by every
 * rule before anything is sent; on a dry run, prints the issue and stops. Otherwise looks up the parent, judges again
 * with its real kind, creates the issue with its labels and parent in one call, and reads it back, failing if GitHub
 * dropped a label or the parent.
 */
import type { IssuesConfig } from "../domain/config.ts";
import type { Draft } from "../domain/draft.ts";
import type { Report } from "../domain/report.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";
export declare function newIssue(draft: Draft, config: IssuesConfig, tracker: IssueTracker): Report;
