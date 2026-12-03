/**
 * `agent-harness issues forms` (spec §3, `forms`): writes one issue form per kind and the config turning blank issues
 * off into the forms folder, only the files that changed. The forms are committed, because GitHub reads them only
 * from the repo.
 */
import type { IssuesConfig } from "../domain/config.ts";
import type { Report } from "../domain/report.ts";
import type { RepoFiles } from "../ports/repo-files.ts";
export declare function writeForms(config: IssuesConfig, files: RepoFiles): Report;
