import type { IssuesConfig } from "./config.ts";
import { type Finding } from "./finding.ts";
/** A file the generator writes: its repo path and its whole text. */
export type Generated = {
    path: string;
    text: string;
};
/** Every file the generator writes, the config last. */
export declare function generatedForms(config: IssuesConfig): Generated[];
/**
 * What is wrong with the committed forms. `present`: the repo paths in the forms folder; `read`: a file's text, or
 * null when it is missing.
 */
export declare function formFindings(config: IssuesConfig, present: string[], read: (path: string) => string | null): Finding[];
