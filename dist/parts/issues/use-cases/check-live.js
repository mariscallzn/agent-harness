import { describeAction, planLabels } from "../domain/label-plan.js";
import { judgement, MARKER } from "../domain/live-note.js";
import { issueFindings } from "../domain/rules.js";
/** The daily run's report on the labels themselves: the changes `labels-sync` would make, if any. */
function labelDrift(tracker, config) {
    const plan = planLabels(tracker.labels(), config);
    if (!plan.length)
        return [];
    const head = "GitHub's labels differ from the config; `agent-harness issues labels-sync` (with the owner's go) would:";
    return [head, ...plan.map((a) => `  ${describeAction(a)}`)];
}
/** Judges every open issue, or only issue `only` on an issue event. */
export function checkLive(tracker, config, only) {
    const issues = tracker.openIssues(MARKER);
    const chosen = only === null ? issues : issues.filter((i) => i.number === only);
    const lines = [];
    let broken = 0;
    for (const issue of chosen) {
        const { report, write } = judgement(issueFindings(issue, config), issue.note?.body ?? null, only !== null, config);
        if (write !== null)
            tracker.writeNote(issue, write);
        if (!report.length)
            continue;
        broken++;
        lines.push(`#${issue.number} ${issue.title}`, ...report.map((f) => `  ${f.why}. Fix: ${f.fix}.`));
    }
    if (only !== null && !chosen.length)
        lines.push(`#${only} is closed or doesn't exist: not judged`);
    if (only === null)
        lines.push(...labelDrift(tracker, config));
    lines.push(broken ? `${broken} issue${broken > 1 ? "s" : ""} with rule breaks` : "every rule holds");
    return { ok: broken === 0, lines };
}
