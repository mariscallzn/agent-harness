import { describeAction, planLabels } from "../domain/label-plan.js";
export function syncLabels(tracker, config, dryRun) {
    const plan = planLabels(tracker.labels(), config);
    if (!plan.length)
        return { ok: true, lines: ["GitHub's labels match the config"] };
    const lines = plan.map((action) => {
        if (!dryRun)
            tracker.changeLabel(action);
        return `${dryRun ? "would " : ""}${describeAction(action)}`;
    });
    return { ok: true, lines };
}
