import { filerOf } from "./filer.js";
import { HOUR } from "./time.js";
/** When the window that ends now began: the issues created since then count. */
export const windowStart = (config, now) => new Date(now.getTime() - config.limits.hours * HOUR);
/** Where `who` stands, from the issues created in the window (others are left out). */
export function standing(who, recent, config, now) {
    const { issues: max, hours } = config.limits;
    const from = windowStart(config, now).getTime();
    const own = (body) => {
        const filer = filerOf(body);
        return filer?.who === who && !filer.ownerAsked;
    };
    const counted = recent
        .filter((i) => i.created.getTime() >= from && own(i.body))
        .map((i) => i.created.getTime())
        .sort((a, b) => a - b);
    const frees = counted.length >= max ? counted[counted.length - max] + hours * HOUR : null;
    return { who, count: counted.length, max, hours, freesAt: frees === null ? null : new Date(frees) };
}
/** Would one more issue go over the limit? */
export const atLimit = (s) => s.count >= s.max;
/** The count against the limit, as a line. */
export const standingLine = (s) => `Limit: ${s.who} has filed ${s.count} of ${s.max} issues on its own in the last ${s.hours} hours`;
/** Why `new` refuses, and what to do instead so nothing is lost. */
export const refusalLines = (s) => [
    `Refused: ${s.who} has filed ${s.count} of ${s.max} issues on its own in the last ${s.hours} hours.`,
    `The window frees up at ${s.freesAt?.toISOString() ?? "once older issues leave it"}. Until then, list what you`,
    "would have filed in a comment on the issue you hold, so nothing is lost.",
];
