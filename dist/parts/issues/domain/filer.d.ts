/**
 * Who filed an issue with `new` (spec §3, `new`, step 3): the one last line the tool adds to the body, naming the filer
 * and whether it filed on its own or because the owner asked. An issue filed on its own gets the triage status. The
 * limit counts the `on its own.` lines, `tree --since` shows the filer, and the body's sections are read without the
 * line. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import type { Issue } from "./issue.ts";
/** Who filed: a value of the `who` family, and whether the owner asked for the issue. */
export type Filer = {
    who: string;
    ownerAsked: boolean;
};
export declare const filerLine: ({ who, ownerAsked }: Filer) => string;
/** The filer the body's last line names, or null when its last line isn't a filer line. */
export declare function filerOf(body: string): Filer | null;
/** The body without its filer line, if it has one. */
export declare const withoutFiler: (body: string) => string;
/** The issue as `new` sends it: the filer's line last in its body, and, filed on its own, the triage status. */
export declare function marked(issue: Issue, filer: Filer, config: IssuesConfig): Issue;
