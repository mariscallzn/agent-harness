/**
 * Whether the project's rules file still says what its findings quote (spec §1, `rulesFile` and `sentences`): a
 * quoted sentence no longer in the file fails the check. Whitespace and line breaks don't count. A link (the house
 * preset's) isn't read: the harness's own tests hold the sentences at the link. Pure.
 */
import type { IssuesConfig } from "./config.ts";
/** What is wrong with the quoted sentences, given the rules file's text (null when the file is missing). */
export declare function sentenceProblems(config: IssuesConfig, text: string | null): string[];
