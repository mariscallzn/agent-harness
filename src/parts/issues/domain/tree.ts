/**
 * The open issues as a tree (spec §3, `tree`): each issue of the parent kind with the issues under it, then the issues
 * under no open parent. Each line shows the issue's labels by family and how many rules it breaks, so an orphan or a
 * broken issue stands out. Since a day, only the issues created on or after it, each with its filer: the morning view
 * of what agents filed overnight. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import { filerOf } from "./filer.ts";
import type { Filed, Issue } from "./issue.ts";
import { allFamilies, kindOf, labelName } from "./labels.ts";
import { issueFindings } from "./rules.ts";

/** The issue's label values family by family, `?` for a family it lacks: `task · ready · P2 · claude · design,store`. */
function tags(issue: Issue, config: IssuesConfig): string {
  return allFamilies(config)
    .map((f) => f.values.filter((v) => issue.labels.includes(labelName(config, f.name, v.value))).map((v) => v.value))
    .map((vs) => (vs.length ? vs.join(",") : "?"))
    .join(" · ");
}

function line(issue: Issue, config: IssuesConfig, indent: string): string {
  const n = issueFindings(issue, config).length;
  const marks = n ? `  ! ${n} rule break${n > 1 ? "s" : ""}` : "";
  return `${indent}#${issue.number} ${issue.title}  [${tags(issue, config)}]${marks}`;
}

/** Who filed the issue with `new`, as its line ends: `filed by claude on its own`. */
function filedBy(issue: Issue): string {
  const filer = filerOf(issue.body);
  if (!filer) return "  (filer unknown)";
  return `  (filed by ${filer.who}${filer.ownerAsked ? ", asked by the owner" : " on its own"})`;
}

/** The tree, one line per issue; with `since`, only the issues created on or after that day, each with its filer. */
export function treeLines(all: Filed[], config: IssuesConfig, since: Date | null = null): string[] {
  const issues = since ? all.filter((i) => i.created >= since) : all;
  const tail = (i: Issue): string => (since ? filedBy(i) : "");
  const tops = issues.filter((i) => kindOf(i.labels, config)?.id === config.parentKind);
  const topNumbers = new Set(tops.map((t) => t.number));
  const out = tops.flatMap((t) => [
    line(t, config, "") + tail(t),
    ...issues.filter((i) => i.parent?.number === t.number).map((c) => line(c, config, "  ") + tail(c)),
  ]);
  const rest = issues.filter((i) => !topNumbers.has(i.number) && !(i.parent && topNumbers.has(i.parent.number)));
  if (rest.length) {
    out.push(since ? `Under no ${config.parentKind} created since then:` : `Under no open ${config.parentKind}:`);
    out.push(...rest.map((r) => line(r, config, "  ") + (r.parent ? `  (parent #${r.parent.number})` : "") + tail(r)));
  }
  return out.length ? out : [since ? "No open issues created since then." : "No open issues."];
}
