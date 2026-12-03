import type { IssuesConfig } from "./config.ts";
import { type IssueFinding } from "./finding.ts";
import { type Issue } from "./issue.ts";
/** Every finding for one issue. */
export declare const issueFindings: (issue: Issue, config: IssuesConfig) => IssueFinding[];
