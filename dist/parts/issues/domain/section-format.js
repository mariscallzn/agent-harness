const ITEM = /^- \[[ x]\] (.+)$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
/** Does the pattern match the text? Tested without the state a `g` or `y` flag keeps between calls. */
export const matches = (pattern, text) => new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, "")).test(text);
/** The day a `YYYY-MM-DD` text names, at midnight UTC, or null when it isn't one or names no real day. */
export function dayOf(text) {
    const m = DATE.exec(text.trim());
    if (!m)
        return null;
    const day = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    return day.toISOString().slice(0, 10) === text.trim() ? day : null;
}
/** How a filled section's text breaks its format, and the fix; null when it keeps it or has none. */
export function formatProblem(text, section) {
    if (section.date && !dayOf(text))
        return { what: "doesn't hold one date", fix: "write one date as YYYY-MM-DD" };
    if (!section.items)
        return null;
    const lines = text
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
    const loose = lines.filter((l) => !ITEM.test(l)).length;
    if (loose) {
        const what = `has ${loose} line${loose > 1 ? "s" : ""} that ${loose > 1 ? "aren't" : "isn't"} a checklist item`;
        return { what, fix: 'start every line with "- [ ] " or "- [x] "' };
    }
    if (section.items === true)
        return null;
    const { pattern } = section.items;
    const off = lines.filter((l) => !matches(pattern, ITEM.exec(l)[1])).length;
    if (!off)
        return null;
    return { what: `has ${off} of ${lines.length} items not matching ${pattern}`, fix: `write each item to match it` };
}
