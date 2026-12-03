/**
 * A finding: what's wrong, the sentence of the project's rules it breaks, and how to fix it (spec §2). An issue's
 * finding also says whether it is only `missing` (still to add, such as a label or the parent) as opposed to wrong.
 */
import type { IssuesConfig, Sentences } from "./config.ts";

export type Finding = { why: string; source: string; fix: string };
export type IssueFinding = Finding & { missing: boolean };

/** Where a rule is written: the rules file and the sentence quoted from it. */
export const quoted = (config: IssuesConfig, rule: keyof Sentences): string =>
  `${config.rulesFile}: "${config.sentences[rule]}"`;

/** A finding as one line a person reads. */
export const findingLine = (f: Finding): string => `${f.why}. ${f.source}. Fix: ${f.fix}.`;
