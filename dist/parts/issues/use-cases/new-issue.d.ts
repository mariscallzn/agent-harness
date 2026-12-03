/**
 * `agent-harness issues new <kind>` (spec §3, `new`): the only way agents create issues. Marks its filer (an issue
 * filed on its own gets the triage status, so `--status` may be left out) and judges it by every rule before anything
 * is sent, then looks for an open issue with the same title and counts the filer's issues against the limit. A dry run prints all of it and stops,
 * having only read. A duplicate gets the new issue's body as a comment instead; over the limit, an issue filed on its
 * own is refused. Otherwise looks up the parent, judges again with its real kind, creates the issue with its labels
 * and parent in one call, and reads it back, failing if GitHub dropped a label or the parent.
 */
import type { IssuesConfig } from "../domain/config.ts";
import type { Draft } from "../domain/draft.ts";
import type { Report } from "../domain/report.ts";
import type { Clock } from "../ports/clock.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";
export declare function newIssue(draft: Draft, config: IssuesConfig, tracker: IssueTracker, clock: Clock): Report;
