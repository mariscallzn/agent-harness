/**
 * The labels a config defines: each family's values joined to the family's name, the kind family made from the
 * kinds, and the protected labels outside every family. Pure.
 */
import type { IssueKind, IssuesConfig, LabelFamily } from "./config.ts";

export const labelName = (family: string, value: string): string => `${family}:${value}`;

/** Every label family, the kind family first with one value per kind. */
export function allFamilies(config: IssuesConfig): LabelFamily[] {
  const values = config.kinds.map((k) => ({ value: k.id, about: k.about }));
  return [{ ...config.kindFamily, count: "one", values }, ...config.families];
}

/** Every label the config defines, with its color and description. */
export const allLabels = (config: IssuesConfig): Array<{ name: string; color: string; about: string }> =>
  allFamilies(config).flatMap((f) =>
    f.values.map((v) => ({ name: labelName(f.name, v.value), color: f.color, about: v.about })),
  );

/** The kind an issue's labels name, or null when they name none or several. */
export function kindOf(labels: string[], config: IssuesConfig): IssueKind | null {
  const named = config.kinds.filter((k) => labels.includes(labelName(config.kindFamily.name, k.id)));
  return named.length === 1 ? named[0]! : null;
}

/** Is this label protected: named in `protectedLabels`, or starting with what comes before a name's ending `*`? */
export const isProtected = (label: string, config: IssuesConfig): boolean =>
  (config.protectedLabels ?? []).some((p) => (p.endsWith("*") ? label.startsWith(p.slice(0, -1)) : label === p));
