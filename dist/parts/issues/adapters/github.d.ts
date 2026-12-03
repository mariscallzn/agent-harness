import type { IssueTracker } from "../ports/issue-tracker.ts";
/** Runs gh with these arguments and this stdin, and returns its stdout; throws when gh fails. */
export type Gh = (args: string[], input?: string) => string;
export declare const runGh: Gh;
export declare const githubTracker: (gh: Gh) => IssueTracker;
