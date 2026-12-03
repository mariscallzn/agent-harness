/**
 * The one comment the live check keeps on an issue (spec §3, `check --live`): found again by the marker on its first
 * line, it lists every finding with its fix, or says the issue keeps every rule now. A secret a finding quotes, as
 * from a title, is blanked, so the comment never repeats one. Also whether a judgement writes
 * it: an issue event leaves alone an issue with no comment yet whose findings are all only missing. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import { type IssueFinding } from "./finding.ts";
export declare const MARKER = "<!-- agent-harness:issues -->";
/** The comment's text for these findings. */
export declare function noteText(findings: IssueFinding[], config: IssuesConfig): string;
/**
 * What one judgement of an issue does: the findings it reports and the comment text to write, or null to write none.
 * `note`: the comment the issue has; `event`: judged on an issue event rather than the daily run.
 */
export declare function judgement(found: IssueFinding[], note: string | null, event: boolean, config: IssuesConfig): {
    report: IssueFinding[];
    write: string | null;
};
