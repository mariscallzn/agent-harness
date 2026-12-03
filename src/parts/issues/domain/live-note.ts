/**
 * The one comment the live check keeps on an issue (spec §3, `check --live`): found again by the marker on its first
 * line, it lists every finding with its fix, or says the issue keeps every rule now. A secret a finding quotes, as
 * from a title, is blanked, so the comment never repeats one. Also whether a judgement writes
 * it: an issue event leaves alone an issue with no comment yet whose findings are all only missing. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import { rulesNamed, type IssueFinding } from "./finding.ts";
import { redacted } from "./secrets.ts";

export const MARKER = "<!-- agent-harness:issues -->";

/** The comment's text for these findings. */
export function noteText(findings: IssueFinding[], config: IssuesConfig): string {
  const file = rulesNamed(config);
  if (!findings.length) return `${MARKER}\nThis issue keeps every rule of ${file} now.\n`;
  const count = findings.length === 1 ? "a rule" : `${findings.length} rules`;
  const items = findings.map((f) => `- ${f.why}. Fix: ${f.fix}.`).join("\n");
  const footer = "Checked by `agent-harness issues check --live`; this comment changes as the issue does.";
  return redacted(`${MARKER}\nThis issue breaks ${count} of ${file}:\n\n${items}\n\n${footer}\n`);
}

/**
 * What one judgement of an issue does: the findings it reports and the comment text to write, or null to write none.
 * `note`: the comment the issue has; `event`: judged on an issue event rather than the daily run.
 */
export function judgement(
  found: IssueFinding[],
  note: string | null,
  event: boolean,
  config: IssuesConfig,
): { report: IssueFinding[]; write: string | null } {
  if (event && note === null && found.every((f) => f.missing)) return { report: [], write: null };
  const text = noteText(found, config);
  const changed = note === null ? found.length > 0 : note !== text;
  return { report: found, write: changed ? text : null };
}
