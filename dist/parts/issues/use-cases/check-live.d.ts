/**
 * `agent-harness issues check --live` (spec §3, `check --live`), in CI: judges the open issues on GitHub, or one on
 * an issue event, and keeps one comment current on each that breaks a rule. The daily run also reports the changes the
 * label sync would make. Fails when an issue breaks a rule. Closed issues are never judged.
 */
import type { IssuesConfig } from "../domain/config.ts";
import type { Report } from "../domain/report.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";
/** Judges every open issue, or only issue `only` on an issue event. */
export declare function checkLive(tracker: IssueTracker, config: IssuesConfig, only: number | null): Report;
