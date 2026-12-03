/**
 * The labels a config defines: each family's values joined to the family's name by the label separator, the kind
 * family made from the kinds, and the protected labels outside every family. Also the two families the part itself
 * reads (spec §1): `status`, which holds the claim and triage values, and `who`, which `--filed-by` names. Pure.
 */
import type { IssueKind, IssuesConfig, LabelFamily } from "./config.ts";

export const STATUS = "status";
export const WHO = "who";

/** A family's value as a label name: `status:ready`, or `status: ready` with the separator `": "`. */
export const labelName = (config: IssuesConfig, family: string, value: string): string =>
  `${family}${config.labelSeparator ?? ":"}${value}`;

/** The family with this name, if the config has one. */
export const family = (config: IssuesConfig, name: string): LabelFamily | undefined =>
  allFamilies(config).find((f) => f.name === name);

/** Every label family, the kind family first with one value per kind. */
export function allFamilies(config: IssuesConfig): LabelFamily[] {
  const values = config.kinds.map((k) => ({ value: k.id, about: k.about }));
  return [{ ...config.kindFamily, count: "one", values }, ...config.families];
}

/** Every label the config defines, with its color and description. */
export const allLabels = (config: IssuesConfig): Array<{ name: string; color: string; about: string }> =>
  allFamilies(config).flatMap((f) =>
    f.values.map((v) => ({ name: labelName(config, f.name, v.value), color: f.color, about: v.about })),
  );

/** The kind an issue's labels name, or null when they name none or several. */
export function kindOf(labels: string[], config: IssuesConfig): IssueKind | null {
  const named = config.kinds.filter((k) => labels.includes(labelName(config, config.kindFamily.name, k.id)));
  return named.length === 1 ? named[0]! : null;
}

/** Is this label protected: named in `protectedLabels`, or starting with what comes before a name's ending `*`? */
export const isProtected = (label: string, config: IssuesConfig): boolean =>
  (config.protectedLabels ?? []).some((p) => (p.endsWith("*") ? label.startsWith(p.slice(0, -1)) : label === p));
