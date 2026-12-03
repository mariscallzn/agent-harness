/**
 * A finding: what's wrong, the sentence of the project's rules it breaks, and how to fix it (spec §2). An issue's
 * finding also names its rule, by the id the known-debt file uses, and says whether it is only `missing` (still to
 * add, such as a label or the parent) as opposed to wrong.
 */
import type { IssuesConfig, Sentences } from "./config.ts";
/** The rules' ids, in the order the rules run. */
export declare const RULE_IDS: readonly ["labels", "stray-labels", "sections", "section-format", "parent", "title", "secrets"];
export type RuleId = (typeof RULE_IDS)[number];
export type Finding = {
    why: string;
    source: string;
    fix: string;
};
export type IssueFinding = Finding & {
    rule: RuleId;
    missing: boolean;
};
/** Is the rules file a link (the house preset's) rather than a file in the project? */
export declare const isLink: (rulesFile: string) => boolean;
/** Where a rule is written: the rules file and the sentence quoted from it. */
export declare const quoted: (config: IssuesConfig, rule: keyof Sentences) => string;
/** The rules file as Markdown names it: a link as a link, a file as code. */
export declare const rulesNamed: (config: IssuesConfig) => string;
/** A finding as one line a person reads. */
export declare const findingLine: (f: Finding) => string;
