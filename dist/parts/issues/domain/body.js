import { withoutFiler } from "./filer.js";
export const NO_RESPONSE = "_No response_";
/** The body for these sections, from their values by section id. */
export const renderBody = (sections, values) => `${sections.map((s) => `### ${s.label}\n\n${values[s.id]?.trim() || NO_RESPONSE}`).join("\n\n")}\n`;
/**
 * The body's sections by label, each text trimmed; `_No response_` reads as empty. Text before the first is dropped,
 * and so is a filer line at the end.
 */
export function parseBody(body) {
    const out = new Map();
    let label = null;
    let lines = [];
    const close = () => {
        const text = lines.join("\n").trim();
        if (label !== null)
            out.set(label, text === NO_RESPONSE ? "" : text);
    };
    for (const line of withoutFiler(body).replace(/\r\n/g, "\n").split("\n")) {
        const heading = /^### (.+?)\s*$/.exec(line);
        if (!heading) {
            lines.push(line);
            continue;
        }
        close();
        label = heading[1];
        lines = [];
    }
    close();
    return out;
}
/** Is a section's text filled in: not empty, and not just the box's prefilled start? */
export const filled = (text, section) => !!text && text !== (section.start ?? "").trim();
