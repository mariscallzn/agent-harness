/**
 * What `agent-harness issues new` was asked to create (spec §3, `new`, step 1): the kind, the title, the labels by
 * family, the parent and each section's text, as a draft the rules judge before anything is sent. Also the flags the
 * command takes and its usage text, both made from the config so they name the real kinds, sections and labels. Pure:
 * the CLI parses the arguments with these flags and hands the result here.
 */
import { renderBody } from "./body.ts";
import type { IssuesConfig } from "./config.ts";
import type { Issue } from "./issue.ts";
import { labelName } from "./labels.ts";

/** The draft issue (number 0, parent not yet looked up), the parent's number, and whether this is a dry run. */
export type Draft = { issue: Issue; parent: number | null; dryRun: boolean };

/** A flag as Node's `parseArgs` takes it. */
export type Flag = { type: "string" | "boolean"; multiple?: boolean };

/** The arguments as parsed: the flags' values by name, and the words that aren't flags. */
export type Parsed = {
  values: Record<string, string | boolean | Array<string | boolean> | undefined>;
  positionals: string[];
};

const sectionIds = (config: IssuesConfig): string[] => [
  ...new Set(config.kinds.flatMap((k) => k.sections.map((s) => s.id))),
];

/** Every flag `new` takes: the title, the parent, dry run, one per label family and one per section. */
export const draftFlags = (config: IssuesConfig): Record<string, Flag> => ({
  title: { type: "string" },
  parent: { type: "string" },
  "dry-run": { type: "boolean" },
  ...Object.fromEntries(config.families.map((f) => [f.name, { type: "string", multiple: true }])),
  ...Object.fromEntries(sectionIds(config).map((id) => [id, { type: "string" }])),
});

/** How to call `new`, with every kind's sections (`*` required) and every family's labels. */
export function usage(config: IssuesConfig): string {
  const flags = config.families.map((f) => `--${f.name} <${f.name}>${f.count === "some" ? "…" : ""}`).join(" ");
  const kinds = config.kinds.map(
    (k) => `  ${k.id}: ${k.sections.map((s) => `--${s.id}${s.required ? "*" : ""}`).join(" ")}`,
  );
  const labels = config.families.map((f) => `  ${f.name}: ${f.values.map((v) => v.value).join(", ")}`);
  return [
    `Usage: agent-harness issues new <kind> --title "<title>" [--parent <number>] ${flags} --<section>="<text>"… [--dry-run]`,
    `Every kind but ${config.parentKind} needs --parent. A repeatable flag is given once per value. Write a section`,
    'as --<section>="<text>", with the =, so text that starts with a dash ("- [ ] …") is read as text.',
    "Kinds and their sections (* required):",
    ...kinds,
    "Labels:",
    ...labels,
  ].join("\n");
}

/** Reads the parsed arguments into a draft; throws an Error that says what is wrong with them. */
export function draftFrom({ values, positionals }: Parsed, config: IssuesConfig): Draft {
  const ids = sectionIds(config);
  const kind = config.kinds.find((k) => k.id === positionals[0]);
  if (!kind || positionals.length !== 1) throw new Error(`name one kind: ${config.kinds.map((k) => k.id).join(", ")}`);
  const foreign = ids.filter((id) => values[id] !== undefined && !kind.sections.some((s) => s.id === id));
  if (foreign.length) throw new Error(`a ${kind.id} has no ${foreign.map((id) => `--${id}`).join(", ")}`);
  const title = String(values.title ?? "").trim();
  if (!title) throw new Error("give the issue a --title");
  const parent = values.parent === undefined ? null : Number(values.parent);
  if (parent !== null && !(Number.isInteger(parent) && parent > 0)) throw new Error("--parent takes an issue number");
  const labels = [
    labelName(config.kindFamily.name, kind.id),
    ...config.families.flatMap((f) =>
      ((values[f.name] as string[] | undefined) ?? []).map((v) => labelName(f.name, v)),
    ),
  ];
  const text = Object.fromEntries(kind.sections.map((s) => [s.id, String(values[s.id] ?? "")]));
  const issue = { number: 0, title, body: renderBody(kind.sections, text), labels, parent: null };
  return { issue, parent, dryRun: values["dry-run"] === true };
}
