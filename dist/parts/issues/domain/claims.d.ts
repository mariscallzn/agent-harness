/**
 * The daily run's warning about likely abandoned claims (spec §3, `check --live`): an issue with the `claim` status
 * and no activity for longer than the claim's hours. Activity is the latest of the event that added the claim status
 * and any comment that isn't the live check's own. The clock's time comes in. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import type { Issue } from "./issue.ts";
/** What happened on an issue: each label added, and each comment, with when. */
export type Activity = {
    labeled: Array<{
        label: string;
        at: Date;
    }>;
    comments: Array<{
        body: string;
        at: Date;
    }>;
};
/** The claim's label: `status:in-progress`, say. */
export declare const claimLabel: (config: IssuesConfig) => string;
/** When the claimed issue last saw activity, or null when nothing shows it. `marker`: the live check's comments. */
export declare function lastActivity(activity: Activity, config: IssuesConfig, marker: string): Date | null;
/** The warning line for a claimed issue, or null when its claim is fresh. */
export declare function staleLine(issue: Issue, last: Date | null, config: IssuesConfig, now: Date): string | null;
