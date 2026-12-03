import type { IssuesConfig } from "./config.ts";
import type { Issue } from "./issue.ts";
/** One line for each date section due within its warning days or past, issue by issue. */
export declare function dueLines(issues: Issue[], config: IssuesConfig, now: Date): string[];
