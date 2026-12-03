/**
 * The open issues as a tree (spec §3, `tree`): each issue of the parent kind with the issues under it, then the issues
 * under no open parent. Each line shows the issue's labels by family and how many rules it breaks, so an orphan or a
 * broken issue stands out. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import type { Issue } from "./issue.ts";
import { allFamilies, kindOf, labelName } from "./labels.ts";
import { issueFindings } from "./rules.ts";

/** The issue's label values family by family, `?` for a family it lacks: `task · ready · P2 · claude · design,store`. */
function tags(issue: Issue, config: IssuesConfig): string {
  return allFamilies(config)
    .map((f) => f.values.filter((v) => issue.labels.includes(labelName(f.name, v.value))).map((v) => v.value))
    .map((vs) => (vs.length ? vs.join(",") : "?"))
    .join(" · ");
}

function line(issue: Issue, config: IssuesConfig, indent: string): string {
  const n = issueFindings(issue, config).length;
  const marks = n ? `  ! ${n} rule break${n > 1 ? "s" : ""}` : "";
  return `${indent}#${issue.number} ${issue.title}  [${tags(issue, config)}]${marks}`;
}

/** The tree, one line per issue. */
export function treeLines(issues: Issue[], config: IssuesConfig): string[] {
  const tops = issues.filter((i) => kindOf(i.labels, config)?.id === config.parentKind);
  const topNumbers = new Set(tops.map((t) => t.number));
  const out = tops.flatMap((t) => [
    line(t, config, ""),
    ...issues.filter((i) => i.parent?.number === t.number).map((c) => line(c, config, "  ")),
  ]);
  const rest = issues.filter((i) => !topNumbers.has(i.number) && !(i.parent && topNumbers.has(i.parent.number)));
  if (rest.length) {
    out.push(`Under no open ${config.parentKind}:`);
    out.push(...rest.map((r) => line(r, config, "  ") + (r.parent ? `  (parent #${r.parent.number})` : "")));
  }
  return out.length ? out : ["No open issues."];
}
