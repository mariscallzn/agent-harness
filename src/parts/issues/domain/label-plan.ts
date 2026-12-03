/**
 * The plan that makes a repo's labels match the config (spec §3, `labels-sync`): create what is missing, edit what
 * differs in color or description, delete every other label except protected ones, which it never changes. Pure: the
 * repo's labels and the config come in, the changes come out, so `--dry-run` prints the same plan the sync applies.
 */
import type { IssuesConfig } from "./config.ts";
import { allLabels, isProtected } from "./labels.ts";

export type Label = { name: string; color: string; description: string };
export type LabelAction = ({ op: "create" | "edit" } & Label) | { op: "delete"; name: string };

export function planLabels(have: Label[], config: IssuesConfig): LabelAction[] {
  const want = allLabels(config).filter((w) => !isProtected(w.name, config));
  const byName = new Map(have.map((h) => [h.name, h]));
  const changes = want.flatMap((w): LabelAction[] => {
    const h = byName.get(w.name);
    const label = { name: w.name, color: w.color, description: w.about };
    if (!h) return [{ op: "create", ...label }];
    const same = h.color.toLowerCase() === w.color.toLowerCase() && h.description === w.about;
    return same ? [] : [{ op: "edit", ...label }];
  });
  const extra = have
    .filter((h) => !want.some((w) => w.name === h.name) && !isProtected(h.name, config))
    .map((h): LabelAction => ({ op: "delete", name: h.name }));
  return [...changes, ...extra];
}

/** One change, as a line a person reads. */
export const describeAction = (a: LabelAction): string =>
  a.op === "delete" ? `delete ${a.name}` : `${a.op} ${a.name} (#${a.color}): ${a.description}`;
