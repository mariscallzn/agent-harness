import type { IssuesConfig } from "../domain/config.ts";
import type { Report } from "../domain/report.ts";
import type { RepoFiles } from "../ports/repo-files.ts";
export declare function check(config: IssuesConfig, files: RepoFiles): Report;
