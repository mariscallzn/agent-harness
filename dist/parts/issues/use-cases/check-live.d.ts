import type { IssuesConfig } from "../domain/config.ts";
import type { Report } from "../domain/report.ts";
import type { Clock } from "../ports/clock.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";
import type { RepoFiles } from "../ports/repo-files.ts";
/**
 * Which issues a run judges (`only`: one; null: every open issue), if it runs on an issue event (an issue still being
 * set up is left alone), if it records the debt, and if it writes nothing (`dryRun`).
 */
export type LiveRun = {
    only: number | null;
    event: boolean;
    recordDebt: boolean;
    dryRun: boolean;
};
export declare function checkLive(tracker: IssueTracker, files: RepoFiles, clock: Clock, config: IssuesConfig, run: LiveRun): Report;
