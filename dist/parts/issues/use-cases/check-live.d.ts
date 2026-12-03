import type { IssuesConfig } from "../domain/config.ts";
import type { Report } from "../domain/report.ts";
import type { Clock } from "../ports/clock.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";
import type { RepoFiles } from "../ports/repo-files.ts";
/** Which issues a run judges (`only`: one, on an issue event; null: every open issue), and if it records the debt. */
export type LiveRun = {
    only: number | null;
    recordDebt: boolean;
};
export declare function checkLive(tracker: IssueTracker, files: RepoFiles, clock: Clock, config: IssuesConfig, run: LiveRun): Report;
