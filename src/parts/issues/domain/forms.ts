/**
 * The issue forms GitHub shows, generated from the config (spec §3, `forms`): one form per kind, a text area per
 * section, the kind's label applied, required boxes marked, and a config that turns blank issues off. Also what is
 * wrong with the committed forms: missing, changed by hand, or not made from the config. Pure.
 */
import { stringify } from "yaml";
import type { IssueKind, IssuesConfig } from "./config.ts";
import { quoted, type Finding } from "./finding.ts";
import { labelName } from "./labels.ts";

/** A file the generator writes: its repo path and its whole text. */
export type Generated = { path: string; text: string };

const yaml = (header: string, value: unknown): string => `${header}\n${stringify(value, { lineWidth: 0 })}`;

/** One kind's form, in GitHub's issue-form schema. */
function form(kind: IssueKind, config: IssuesConfig): unknown {
  return {
    name: kind.name,
    description: kind.about,
    labels: [labelName(config, config.kindFamily.name, kind.id)],
    body: kind.sections.map((s) => ({
      type: "textarea",
      id: s.id,
      attributes: { label: s.label, description: s.about, ...(s.start ? { value: s.start } : {}) },
      validations: { required: s.required },
    })),
  };
}

/** Every file the generator writes, the config last. */
export function generatedForms(config: IssuesConfig): Generated[] {
  const { folder, header } = config.forms;
  return [
    ...config.kinds.map((k) => ({ path: `${folder}${k.id}.yml`, text: yaml(header, form(k, config)) })),
    { path: `${folder}config.yml`, text: yaml(header, { blank_issues_enabled: false }) },
  ];
}

/**
 * What is wrong with the committed forms. `present`: the repo paths in the forms folder; `read`: a file's text, or
 * null when it is missing.
 */
export function formFindings(
  config: IssuesConfig,
  present: string[],
  read: (path: string) => string | null,
): Finding[] {
  const source = quoted(config, "forms");
  const regenerate = "run `agent-harness issues forms` and commit what it writes; change the config, never the form";
  const wanted = generatedForms(config);
  const stale = wanted.flatMap((g): Finding[] => {
    const text = read(g.path);
    if (text === null) return [{ why: `\`${g.path}\` is missing`, source, fix: regenerate }];
    if (text !== g.text)
      return [{ why: `\`${g.path}\` differs from what the config generates`, source, fix: regenerate }];
    return [];
  });
  const extra = present
    .filter((p) => !wanted.some((g) => g.path === p))
    .map((p) => ({
      why: `\`${p}\` is not generated from the config`,
      source,
      fix: "remove it; a new form is a new kind in agent-harness.config.ts, then `agent-harness issues forms`",
    }));
  return [...stale, ...extra];
}
