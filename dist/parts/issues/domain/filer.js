import { labelName, STATUS } from "./labels.js";
const LINE = /^Filed by (\S+) with agent-harness, (on its own|asked by the owner)\.$/;
export const filerLine = ({ who, ownerAsked }) => `Filed by ${who} with agent-harness, ${ownerAsked ? "asked by the owner" : "on its own"}.`;
const lines = (body) => body.replace(/\r\n/g, "\n").trimEnd().split("\n");
/** The filer the body's last line names, or null when its last line isn't a filer line. */
export function filerOf(body) {
    const m = LINE.exec(lines(body).at(-1)?.trim() ?? "");
    return m ? { who: m[1], ownerAsked: m[2] === "asked by the owner" } : null;
}
/** The body without its filer line, if it has one. */
export const withoutFiler = (body) => (filerOf(body) ? lines(body).slice(0, -1).join("\n") : body);
/** The issue as `new` sends it: the filer's line last in its body, and, filed on its own, the triage status. */
export function marked(issue, filer, config) {
    const body = `${issue.body.trimEnd()}\n\n${filerLine(filer)}\n`;
    if (filer.ownerAsked)
        return { ...issue, body };
    const status = labelName(config, STATUS, "");
    const labels = [...issue.labels.filter((l) => !l.startsWith(status)), labelName(config, STATUS, config.triage)];
    return { ...issue, body, labels };
}
