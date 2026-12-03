/**
 * `agent-harness issues forms` (spec §3, `forms`): writes one issue form per kind and the config turning blank issues
 * off into the forms folder, only the files that changed. The forms are committed, because GitHub reads them only
 * from the repo.
 */
import type { IssuesConfig } from "../domain/config.ts";
import { generatedForms } from "../domain/forms.ts";
import type { Report } from "../domain/report.ts";
import type { RepoFiles } from "../ports/repo-files.ts";

export function writeForms(config: IssuesConfig, files: RepoFiles): Report {
  const lines = generatedForms(config).map((g) => {
    const same = files.read(g.path) === g.text;
    if (!same) files.write(g.path, g.text);
    return `${same ? "unchanged" : "wrote"} ${g.path}`;
  });
  return { ok: true, lines };
}
