import { allLabels, isProtected } from "./labels.js";
export function planLabels(have, config) {
    const want = allLabels(config).filter((w) => !isProtected(w.name, config));
    const byName = new Map(have.map((h) => [h.name, h]));
    const changes = want.flatMap((w) => {
        const h = byName.get(w.name);
        const label = { name: w.name, color: w.color, description: w.about };
        if (!h)
            return [{ op: "create", ...label }];
        const same = h.color.toLowerCase() === w.color.toLowerCase() && h.description === w.about;
        return same ? [] : [{ op: "edit", ...label }];
    });
    const extra = have
        .filter((h) => !want.some((w) => w.name === h.name) && !isProtected(h.name, config))
        .map((h) => ({ op: "delete", name: h.name }));
    return [...changes, ...extra];
}
/** One change, as a line a person reads. */
export const describeAction = (a) => a.op === "delete" ? `delete ${a.name}` : `${a.op} ${a.name} (#${a.color}): ${a.description}`;
