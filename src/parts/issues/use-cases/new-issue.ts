/**
 * `agent-harness issues new <kind>` (spec §3, `new`): the only way agents create issues. Judges the draft by every
 * rule before anything is sent; on a dry run, prints the issue and stops. Otherwise looks up the parent, judges again
 * with its real kind, creates the issue with its labels and parent in one call, and reads it back, failing if GitHub
 * dropped a label or the parent.
 */
import type { IssuesConfig } from "../domain/config.ts";
import type { Draft } from "../domain/draft.ts";
import { findingLine, type IssueFinding } from "../domain/finding.ts";
import { labelName } from "../domain/labels.ts";
import type { Report } from "../domain/report.ts";
import { issueFindings } from "../domain/rules.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";

const refused = (found: IssueFinding[]): Report => ({ ok: false, lines: found.map(findingLine) });

function dryRun({ issue, parent }: Draft): Report {
  const above = parent === null ? "none" : `#${parent} (its kind is checked when the issue is created)`;
  const head = ["Dry run: nothing sent.", `Title: ${issue.title}`, `Labels: ${issue.labels.join(", ")}`];
  return { ok: true, lines: [...head, `Parent: ${above}`, "", issue.body.trimEnd()] };
}

export function newIssue(draft: Draft, config: IssuesConfig, tracker: IssueTracker): Report {
  // The parent's kind is known only once it is looked up; until then it is taken to be the one it must be.
  const top = labelName(config.kindFamily.name, config.parentKind);
  const assumed = draft.parent === null ? null : { number: draft.parent, labels: [top] };
  const before = issueFindings({ ...draft.issue, parent: assumed }, config);
  if (before.length) return refused(before);
  if (draft.dryRun) return dryRun(draft);
  const parent = draft.parent === null ? null : tracker.issue(draft.parent);
  const after = issueFindings({ ...draft.issue, parent }, config);
  if (after.length) return refused(after);
  const known = new Set(tracker.labels().map((l) => l.name));
  const unknown = draft.issue.labels.filter((l) => !known.has(l));
  if (unknown.length) {
    return {
      ok: false,
      lines: [`GitHub has no label ${unknown.join(", ")}: run \`agent-harness issues labels-sync\``],
    };
  }
  const made = tracker.create(draft.issue, parent?.id ?? null);
  const back = tracker.issue(made.number);
  const dropped = draft.issue.labels.filter((l) => !back.labels.includes(l));
  if (parent && back.parent !== parent.number) dropped.push(`parent #${parent.number}`);
  if (dropped.length) {
    return { ok: false, lines: [`created #${made.number} (${made.url}), but GitHub dropped ${dropped.join(", ")}`] };
  }
  return { ok: true, lines: [`created #${made.number}: ${made.url}`] };
}
