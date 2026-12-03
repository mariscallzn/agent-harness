import type { IssuesConfig } from "./config.ts";
import type { Filer } from "./filer.ts";
import type { Issue } from "./issue.ts";
/** The draft issue (number 0, parent not yet looked up), the parent's number, who files it, and if it's a dry run. */
export type Draft = {
    issue: Issue;
    parent: number | null;
    filer: Filer;
    dryRun: boolean;
};
/** A flag as Node's `parseArgs` takes it. */
export type Flag = {
    type: "string" | "boolean";
    multiple?: boolean;
};
/** The arguments as parsed: the flags' values by name, and the words that aren't flags. */
export type Parsed = {
    values: Record<string, string | boolean | Array<string | boolean> | undefined>;
    positionals: string[];
};
/** Every flag `new` takes: the title, the parent, dry run, one per label family and one per section. */
export declare const draftFlags: (config: IssuesConfig) => Record<string, Flag>;
/** How to call `new`, with every kind's sections (`*` required) and every family's labels. */
export declare function usage(config: IssuesConfig): string;
/** Reads the parsed arguments into a draft; throws an Error that says what is wrong with them. */
export declare function draftFrom({ values, positionals }: Parsed, config: IssuesConfig): Draft;
