import { findingLine } from "../domain/finding.js";
import { labelName } from "../domain/labels.js";
import { issueFindings } from "../domain/rules.js";
const refused = (found) => ({ ok: false, lines: found.map(findingLine) });
function dryRun({ issue, parent }) {
    const above = parent === null ? "none" : `#${parent} (its kind is checked when the issue is created)`;
    const head = ["Dry run: nothing sent.", `Title: ${issue.title}`, `Labels: ${issue.labels.join(", ")}`];
    return { ok: true, lines: [...head, `Parent: ${above}`, "", issue.body.trimEnd()] };
}
export function newIssue(draft, config, tracker) {
    // The parent's kind is known only once it is looked up; until then it is taken to be the one it must be.
    const top = labelName(config.kindFamily.name, config.parentKind);
    const assumed = draft.parent === null ? null : { number: draft.parent, labels: [top] };
    const before = issueFindings({ ...draft.issue, parent: assumed }, config);
    if (before.length)
        return refused(before);
    if (draft.dryRun)
        return dryRun(draft);
    const parent = draft.parent === null ? null : tracker.issue(draft.parent);
    const after = issueFindings({ ...draft.issue, parent }, config);
    if (after.length)
        return refused(after);
    const known = new Set(tracker.labels().map((l) => l.name));
    const unknown = draft.issue.labels.filter((l) => !known.has(l));
    if (unknown.length) {
        return {
            ok: false,
            lines: [`GitHub has no label ${unknown.join(", ")}: run \`agent-harness issues labels-sync\``],
        };
    }
    const made = tracker.create(draft.issue, parent?.id ?? null);
    const back = tracker.issue(made.number);
    const dropped = draft.issue.labels.filter((l) => !back.labels.includes(l));
    if (parent && back.parent !== parent.number)
        dropped.push(`parent #${parent.number}`);
    if (dropped.length) {
        return { ok: false, lines: [`created #${made.number} (${made.url}), but GitHub dropped ${dropped.join(", ")}`] };
    }
    return { ok: true, lines: [`created #${made.number}: ${made.url}`] };
}
