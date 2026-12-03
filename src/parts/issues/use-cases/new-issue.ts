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
import type { Titled } from "../domain/duplicate.ts";
import { duplicateOf } from "../domain/duplicate.ts";
import { marked } from "../domain/filer.ts";
import { findingLine, type IssueFinding } from "../domain/finding.ts";
import type { Issue } from "../domain/issue.ts";
import { labelName } from "../domain/labels.ts";
import { atLimit, refusalLines, standing, standingLine, windowStart, type Standing } from "../domain/limit.ts";
import type { Report } from "../domain/report.ts";
import { issueFindings } from "../domain/rules.ts";
import type { Clock } from "../ports/clock.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";

const refused = (found: IssueFinding[]): Report => ({ ok: false, lines: found.map(findingLine) });

/** What a dry run prints: the issue as it would be sent, the duplicate and the count against the limit. */
function dryRun(issue: Issue, draft: Draft, same: Titled | null, stand: Standing): Report {
  const above = draft.parent === null ? "none" : `#${draft.parent} (its kind is checked when the issue is created)`;
  const twin = same ? `#${same.number} ${same.url}: the new issue's body would be a comment there instead` : "none";
  const limit = draft.filer.ownerAsked
    ? `${standingLine(stand)}; asked by the owner, so never refused`
    : `${standingLine(stand)}${atLimit(stand) ? "; it would be refused" : ""}`;
  const head = ["Dry run: nothing sent.", `Title: ${issue.title}`, `Labels: ${issue.labels.join(", ")}`];
  return { ok: true, lines: [...head, `Parent: ${above}`, `Duplicate: ${twin}`, limit, "", issue.body.trimEnd()] };
}

/** Looks up the parent, judges again with its real kind, creates the issue and reads it back. */
function create(issue: Issue, parentNumber: number | null, config: IssuesConfig, tracker: IssueTracker): Report {
  const parent = parentNumber === null ? null : tracker.issue(parentNumber);
  const after = issueFindings({ ...issue, parent }, config);
  if (after.length) return refused(after);
  const known = new Set(tracker.labels().map((l) => l.name));
  const unknown = issue.labels.filter((l) => !known.has(l));
  if (unknown.length) {
    return {
      ok: false,
      lines: [`GitHub has no label ${unknown.join(", ")}: run \`agent-harness issues labels-sync\``],
    };
  }
  const made = tracker.create(issue, parent?.id ?? null);
  const back = tracker.issue(made.number);
  const dropped = issue.labels.filter((l) => !back.labels.includes(l));
  if (parent && back.parent !== parent.number) dropped.push(`parent #${parent.number}`);
  if (dropped.length) {
    return { ok: false, lines: [`created #${made.number} (${made.url}), but GitHub dropped ${dropped.join(", ")}`] };
  }
  return { ok: true, lines: [`created #${made.number}: ${made.url}`] };
}

export function newIssue(draft: Draft, config: IssuesConfig, tracker: IssueTracker, clock: Clock): Report {
  // The parent's kind is known only once it is looked up; until then it is taken to be the one it must be.
  const top = labelName(config, config.kindFamily.name, config.parentKind);
  const assumed = draft.parent === null ? null : { number: draft.parent, labels: [top] };
  // Filed on its own, the issue is judged with the triage status it will get, so `--status` may be left out.
  const issue = marked(draft.issue, draft.filer, config);
  const before = issueFindings({ ...issue, parent: assumed }, config);
  if (before.length) return refused(before);
  const same = duplicateOf(issue.title, tracker.openTitles());
  const now = clock.now();
  const stand = standing(draft.filer.who, tracker.createdSince(windowStart(config, now)), config, now);
  if (draft.dryRun) return dryRun(issue, draft, same, stand);
  if (same) {
    const comment = tracker.comment(same.number, issue.body);
    const why = `#${same.number} ${same.url} has the same title, so created nothing: its body is a comment there`;
    return { ok: true, lines: [why, comment] };
  }
  if (!draft.filer.ownerAsked && atLimit(stand)) return { ok: false, lines: refusalLines(stand) };
  return create(issue, draft.parent, config, tracker);
}
