/**
 * The open issues as a tree (spec §3, `tree`): each issue of the parent kind with the issues under it, then the issues
 * under no open parent. Each line shows the issue's labels by family and how many rules it breaks, so an orphan or a
 * broken issue stands out. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import type { Issue } from "./issue.ts";
/** The tree, one line per issue. */
export declare function treeLines(issues: Issue[], config: IssuesConfig): string[];
