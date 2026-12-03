/**
 * Who filed an issue with `new` (spec §3, `new`, step 3): the one last line the tool adds to the body, naming the filer
 * and whether it filed on its own or because the owner asked. An issue filed on its own gets the triage status. The
 * limit counts the `on its own.` lines, `tree --since` shows the filer, and the body's sections are read without the
 * line. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import type { Issue } from "./issue.ts";
import { labelName, STATUS } from "./labels.ts";

/** Who filed: a value of the `who` family, and whether the owner asked for the issue. */
export type Filer = { who: string; ownerAsked: boolean };

const LINE = /^Filed by (\S+) with agent-harness, (on its own|asked by the owner)\.$/;

export const filerLine = ({ who, ownerAsked }: Filer): string =>
  `Filed by ${who} with agent-harness, ${ownerAsked ? "asked by the owner" : "on its own"}.`;

const lines = (body: string): string[] => body.replace(/\r\n/g, "\n").trimEnd().split("\n");

/** The filer the body's last line names, or null when its last line isn't a filer line. */
export function filerOf(body: string): Filer | null {
  const m = LINE.exec(lines(body).at(-1)?.trim() ?? "");
  return m ? { who: m[1]!, ownerAsked: m[2] === "asked by the owner" } : null;
}

/** The body without its filer line, if it has one. */
export const withoutFiler = (body: string): string => (filerOf(body) ? lines(body).slice(0, -1).join("\n") : body);

/** The issue as `new` sends it: the filer's line last in its body, and, filed on its own, the triage status. */
export function marked(issue: Issue, filer: Filer, config: IssuesConfig): Issue {
  const body = `${issue.body.trimEnd()}\n\n${filerLine(filer)}\n`;
  if (filer.ownerAsked) return { ...issue, body };
  const status = labelName(config, STATUS, "");
  const labels = [...issue.labels.filter((l) => !l.startsWith(status)), labelName(config, STATUS, config.triage)];
  return { ...issue, body, labels };
}
