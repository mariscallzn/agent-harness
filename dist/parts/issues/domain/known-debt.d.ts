/**
 * The known-debt file (spec §3, `check --live`): the findings that existed when a project adopted the harness, as a
 * JSON array of `{ "issue": <number>, "rule": "<rule id>" }` sorted by issue then rule. A listed finding is reported,
 * not failed; a listed finding that no longer occurs fails, with the fix "remove this entry", so the list only shrinks.
 * Pure.
 */
import type { IssuesConfig } from "./config.ts";
import { type RuleId } from "./finding.ts";
export type Debt = {
    issue: number;
    rule: RuleId;
};
export declare const DEFAULT_KNOWN_DEBT = ".github/issues-known-debt.json";
export declare const debtPath: (config: IssuesConfig) => string;
export declare const debtKey: (d: Debt) => string;
/** The file's entries; none when it is missing. Throws an Error naming the file when it isn't such an array. */
export declare function parseDebt(text: string | null, path: string): Debt[];
/** The file's text for these entries: each once, sorted by issue then rule, one per line. */
export declare function debtText(entries: Debt[]): string;
/** The entries that no longer occur, among those about the judged issues (every issue when `judged` is null). */
export declare function staleDebt(debt: Debt[], found: Debt[], judged: number[] | null): Debt[];
