/**
 * What the issues part needs from wherever the issues live: open issues with their parent and the live check's
 * comment, open titles, recent issues, an issue's activity, one issue by number, the repo's labels, and the writes it
 * makes. GitHub over REST implements it.
 */
import type { Activity } from "../domain/claims.ts";
import type { Titled } from "../domain/duplicate.ts";
import type { Filed, Issue } from "../domain/issue.ts";
import type { Label, LabelAction } from "../domain/label-plan.ts";
import type { Created } from "../domain/limit.ts";
/** An open issue, with the live check's comment on it (by its address), if there is one. */
export type TrackedIssue = Filed & {
    note: {
        id: string;
        body: string;
    } | null;
};
/** An issue as stored: its id (what a parent is set by), number, link, labels and its parent's number. */
export type Stored = {
    id: number;
    number: number;
    url: string;
    labels: string[];
    parent: number | null;
};
export type IssueTracker = {
    /** Every open issue, oldest first, pull requests left out, each with its parent and the comment opening `marker`. */
    openIssues(marker: string): TrackedIssue[];
    /** One open issue, as `openIssues` gives it, read alone; null when it's closed, a pull request or doesn't exist. */
    openIssue(number: number, marker: string): TrackedIssue | null;
    /** Every open issue's number, title and link, pull requests left out: what a new title is matched against. */
    openTitles(): Titled[];
    /** Every issue, open or closed, created at or after `since`, pull requests left out. */
    createdSince(since: Date): Created[];
    /** The labels added to an issue and its comments, each with when. */
    activity(number: number): Activity;
    /** One issue, open or closed; throws when there is none. */
    issue(number: number): Stored;
    labels(): Label[];
    /** Creates an issue with its labels, and under the parent with this id when one is given, in one call. */
    create(issue: Pick<Issue, "title" | "body" | "labels">, parentId: number | null): Stored;
    /** Adds a comment to an issue and returns the comment's link. */
    comment(number: number, body: string): string;
    /** Writes the live check's comment on an issue: edits the one it has, or adds it. */
    writeNote(issue: TrackedIssue, body: string): void;
    changeLabel(action: LabelAction): void;
};
