/**
 * The open issues as a tree (spec §3, `tree`): each issue of the parent kind with the issues under it, then the issues
 * under no open parent. Each line shows the issue's labels by family and how many rules it breaks, so an orphan or a
 * broken issue stands out. Since a day, only the issues created on or after it, each with its filer: the morning view
 * of what agents filed overnight. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import type { Filed } from "./issue.ts";
/** The tree, one line per issue; with `since`, only the issues created on or after that day, each with its filer. */
export declare function treeLines(all: Filed[], config: IssuesConfig, since?: Date | null): string[];
