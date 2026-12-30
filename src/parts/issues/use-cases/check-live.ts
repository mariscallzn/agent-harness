/**
 * `agent-harness issues check --live` (spec §3, `check --live`), in CI or by hand: judges the open issues on GitHub,
 * or one alone, and keeps one comment current on each that breaks a rule. A finding listed in the project's
 * known-debt file is reported, not failed; a listed finding that no longer occurs fails. `--record-debt` writes that
 * file from today's findings, only when it doesn't exist yet. The daily run also reports the changes the label sync
 * would make, likely abandoned claims and due dates. Fails when an issue breaks a rule outside the known debt, or when
 * the one issue asked about is closed or doesn't exist: closed issues are never judged. What it prints goes to CI's
 * log, so any secret in it is blanked. `--dry-run` prints the same and writes nothing.
 */
import { claimLabel, lastActivity, staleLine } from "../domain/claims.ts";
import type { IssuesConfig } from "../domain/config.ts";
import { dueLines } from "../domain/due-dates.ts";
import type { IssueFinding } from "../domain/finding.ts";
import { debtKey, debtPath, debtText, parseDebt, staleDebt, type Debt } from "../domain/known-debt.ts";
import { describeAction, planLabels } from "../domain/label-plan.ts";
import { judgement, MARKER } from "../domain/live-note.ts";
import type { Report } from "../domain/report.ts";
import { issueFindings } from "../domain/rules.ts";
import { redacted } from "../domain/secrets.ts";
import type { Clock } from "../ports/clock.ts";
import type { IssueTracker, TrackedIssue } from "../ports/issue-tracker.ts";
import type { RepoFiles } from "../ports/repo-files.ts";

/**
 * Which issues a run judges (`only`: one; null: every open issue), if it runs on an issue event (an issue still being
 * set up is left alone), if it records the debt, and if it writes nothing (`dryRun`).
 */
export type LiveRun = { only: number | null; event: boolean; recordDebt: boolean; dryRun: boolean };

const indented = (head: string, lines: string[]): string[] =>
  lines.length ? [head, ...lines.map((l) => `  ${l}`)] : [];

/** The daily run's report on the labels themselves: the changes `labels-sync` would make, if any. */
function labelDrift(tracker: IssueTracker, config: IssuesConfig): string[] {
  const head =
    "GitHub's labels differ from the config; `agent-harness issues labels-sync` (with the owner's go) would:";
  return indented(head, planLabels(tracker.labels(), config).map(describeAction));
}

/** The daily run's report on claims with no activity for longer than the claim's hours. */
function staleClaims(issues: TrackedIssue[], tracker: IssueTracker, config: IssuesConfig, now: Date): string[] {
  const claimed = issues.filter((i) => i.labels.includes(claimLabel(config)));
  const lines = claimed.flatMap(
    (i) => staleLine(i, lastActivity(tracker.activity(i.number), config, MARKER), config, now) ?? [],
  );
  return indented("Likely abandoned claims:", lines);
}

/** Judges one issue: keeps its comment current unless the run is dry, and returns what to report, if it fails the run and if its comment changes. */
function judgeOne(
  issue: TrackedIssue,
  found: IssueFinding[],
  debt: Debt[],
  run: LiveRun,
  tracker: IssueTracker,
  config: IssuesConfig,
): { lines: string[]; fails: boolean; comments: boolean } {
  const { report, write } = judgement(found, issue.note?.body ?? null, run.event, config);
  if (write !== null && !run.dryRun) tracker.writeNote(issue, write);
  const owed = new Set(debt.map(debtKey));
  const isDebt = (f: IssueFinding): boolean => owed.has(debtKey({ issue: issue.number, rule: f.rule }));
  const lines = report.map((f) => `  ${f.why}. Fix: ${f.fix}.${isDebt(f) ? " (known debt)" : ""}`);
  return {
    lines: lines.length ? [`#${issue.number} ${issue.title}`, ...lines] : [],
    fails: report.some((f) => !isDebt(f)),
    comments: write !== null,
  };
}

/** The known debt, or the debt this run records; what to say about it first. */
function knownDebt(
  files: RepoFiles,
  config: IssuesConfig,
  found: Debt[],
  record: boolean,
): { debt: Debt[]; lines: string[] } {
  const path = debtPath(config);
  if (!record) return { debt: parseDebt(files.read(path), path), lines: [] };
  files.write(path, debtText(found));
  return {
    debt: found,
    lines: [
      `recorded ${new Set(found.map(debtKey)).size} findings as known debt in ${path}; commit it with the owner's go`,
    ],
  };
}

export function checkLive(
  tracker: IssueTracker,
  files: RepoFiles,
  clock: Clock,
  config: IssuesConfig,
  run: LiveRun,
): Report {
  const path = debtPath(config);
  if (run.recordDebt && files.read(path) !== null) {
    return { ok: false, lines: [`${path} exists already; it only shrinks, so edit it rather than record it again`] };
  }
  const one = run.only === null ? null : tracker.openIssue(run.only, MARKER);
  if (run.only !== null && !one) {
    return { ok: false, lines: [`#${run.only} is closed or doesn't exist: not judged. Fix: name an open issue.`] };
  }
  const issues = one ? [one] : tracker.openIssues(MARKER);
  const judged = issues.map((issue) => ({ issue, found: issueFindings(issue, config) }));
  const found = judged.flatMap(({ issue, found }) => found.map((f) => ({ issue: issue.number, rule: f.rule })));
  const { debt, lines } = knownDebt(files, config, found, run.recordDebt);
  const results = judged.map(({ issue, found }) => judgeOne(issue, found, debt, run, tracker, config));
  lines.push(...results.flatMap((r) => r.lines));
  const paid = staleDebt(debt, found, run.only === null ? null : [run.only]);
  lines.push(
    ...paid.map((d) => `${path}: issue #${d.issue}, rule ${d.rule}: no longer occurs. Fix: remove this entry.`),
  );
  if (run.only === null) {
    const now = clock.now();
    lines.push(...labelDrift(tracker, config), ...staleClaims(issues, tracker, config, now));
    lines.push(...indented("Due dates:", dueLines(issues, config, now)));
  }
  if (run.dryRun) {
    const count = results.filter((r) => r.comments).length;
    lines.push(`Dry run: nothing written; a real run would add or edit ${count} comment${count === 1 ? "" : "s"}`);
  }
  const broken = results.filter((r) => r.fails).length;
  lines.push(broken ? `${broken} issue${broken > 1 ? "s" : ""} with rule breaks` : "every rule holds");
  return { ok: broken === 0 && paid.length === 0, lines: lines.map(redacted) };
}
