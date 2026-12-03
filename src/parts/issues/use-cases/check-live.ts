/**
 * `agent-harness issues check --live` (spec §3, `check --live`), in CI: judges the open issues on GitHub, or one on
 * an issue event, and keeps one comment current on each that breaks a rule. The daily run also reports the changes the
 * label sync would make. Fails when an issue breaks a rule. Closed issues are never judged.
 */
import type { IssuesConfig } from "../domain/config.ts";
import { describeAction, planLabels } from "../domain/label-plan.ts";
import { judgement, MARKER } from "../domain/live-note.ts";
import type { Report } from "../domain/report.ts";
import { issueFindings } from "../domain/rules.ts";
import type { IssueTracker } from "../ports/issue-tracker.ts";

/** The daily run's report on the labels themselves: the changes `labels-sync` would make, if any. */
function labelDrift(tracker: IssueTracker, config: IssuesConfig): string[] {
  const plan = planLabels(tracker.labels(), config);
  if (!plan.length) return [];
  const head =
    "GitHub's labels differ from the config; `agent-harness issues labels-sync` (with the owner's go) would:";
  return [head, ...plan.map((a) => `  ${describeAction(a)}`)];
}

/** Judges every open issue, or only issue `only` on an issue event. */
export function checkLive(tracker: IssueTracker, config: IssuesConfig, only: number | null): Report {
  const issues = tracker.openIssues(MARKER);
  const chosen = only === null ? issues : issues.filter((i) => i.number === only);
  const lines: string[] = [];
  let broken = 0;
  for (const issue of chosen) {
    const { report, write } = judgement(issueFindings(issue, config), issue.note?.body ?? null, only !== null, config);
    if (write !== null) tracker.writeNote(issue, write);
    if (!report.length) continue;
    broken++;
    lines.push(`#${issue.number} ${issue.title}`, ...report.map((f) => `  ${f.why}. Fix: ${f.fix}.`));
  }
  if (only !== null && !chosen.length) lines.push(`#${only} is closed or doesn't exist: not judged`);
  if (only === null) lines.push(...labelDrift(tracker, config));
  lines.push(broken ? `${broken} issue${broken > 1 ? "s" : ""} with rule breaks` : "every rule holds");
  return { ok: broken === 0, lines };
}
