/**
 * An issue tracker over data, for the use cases' tests: it answers from the issues and labels it holds, keeps what is
 * written to it, and records every write as a line. An issue's creation time defaults to `CREATED`.
 */
import type { Activity } from "../../src/parts/issues/domain/claims.ts";
import type { Issue } from "../../src/parts/issues/domain/issue.ts";
import type { Label } from "../../src/parts/issues/domain/label-plan.ts";
import type { IssueTracker, Stored, TrackedIssue } from "../../src/parts/issues/ports/issue-tracker.ts";

export type FakeIssue = Omit<TrackedIssue, "created"> & { created?: Date; open?: boolean; activity?: Activity };

export const CREATED = new Date("2026-12-01T09:00:00Z");
const tracked = (i: FakeIssue): TrackedIssue => ({ ...i, created: i.created ?? CREATED });

/** `drop`: labels GitHub silently drops on creation, `"parent"` to drop the parent. */
export function fakeTracker(issues: FakeIssue[], labels: Label[], drop: string[] = []) {
  const writes: string[] = [];
  const stored = (i: Issue): Stored => ({
    id: 100 + i.number,
    number: i.number,
    url: `https://example.test/issues/${i.number}`,
    labels: i.labels,
    parent: i.parent?.number ?? null,
  });
  const find = (n: number): FakeIssue => {
    const found = issues.find((i) => i.number === n);
    if (!found) throw new Error(`no issue #${n}`);
    return found;
  };
  const tracker: IssueTracker = {
    openIssues: () => issues.filter((i) => i.open !== false).map(tracked),
    openIssue: (n) => {
      const found = issues.find((i) => i.number === n && i.open !== false);
      return found ? tracked(found) : null;
    },
    openTitles: () =>
      issues.filter((i) => i.open !== false).map((i) => ({ number: i.number, title: i.title, url: stored(i).url })),
    createdSince: (since) =>
      issues
        .map(tracked)
        .filter((i) => i.created >= since)
        .map((i) => ({ number: i.number, created: i.created, body: i.body })),
    activity: (n) => find(n).activity ?? { labeled: [], comments: [] },
    issue: (n) => stored(find(n)),
    labels: () => labels,
    create: (draft, parentId) => {
      writes.push(`create ${draft.title} under ${parentId}`);
      const parent = parentId === null || drop.includes("parent") ? null : find(parentId - 100);
      const made: FakeIssue = {
        ...draft,
        labels: draft.labels.filter((l) => !drop.includes(l)),
        number: Math.max(...issues.map((i) => i.number)) + 1,
        parent: parent && { number: parent.number, labels: parent.labels },
        note: null,
      };
      issues.push(made);
      return stored(made);
    },
    comment: (n, body) => {
      writes.push(`comment on #${n}: ${body.trimEnd().split("\n").at(-1)}`);
      return `https://example.test/issues/${n}#comment`;
    },
    writeNote: (issue, body) => {
      writes.push(`${issue.note ? "edit" : "add"} note on #${issue.number}`);
      find(issue.number).note = { id: `note-${issue.number}`, body };
    },
    changeLabel: (a) => writes.push(`${a.op} ${a.name}`),
  };
  return { tracker, writes, issues };
}

/** The repo's labels exactly as the config defines them. */
export const labelsOf = (all: Array<{ name: string; color: string; about: string }>): Label[] =>
  all.map((l) => ({ name: l.name, color: l.color, description: l.about }));
