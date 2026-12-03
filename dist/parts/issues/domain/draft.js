/**
 * What `agent-harness issues new` was asked to create (spec §3, `new`, steps 1 and 3): the kind, the title, the labels
 * by family, the parent, each section's text and who files it, as a draft the rules judge before anything is sent. Also
 * the flags the command takes and its usage text, both made from the config so they name the real kinds, sections and
 * labels. Pure: the CLI parses the arguments with these flags and hands the result here.
 */
import { renderBody } from "./body.js";
import { family, labelName, WHO } from "./labels.js";
const sectionIds = (config) => [
    ...new Set(config.kinds.flatMap((k) => k.sections.map((s) => s.id))),
];
/** Every flag `new` takes: the title, the parent, dry run, one per label family and one per section. */
export const draftFlags = (config) => ({
    title: { type: "string" },
    parent: { type: "string" },
    "filed-by": { type: "string" },
    "owner-asked": { type: "boolean" },
    "dry-run": { type: "boolean" },
    ...Object.fromEntries(config.families.map((f) => [f.name, { type: "string", multiple: true }])),
    ...Object.fromEntries(sectionIds(config).map((id) => [id, { type: "string" }])),
});
/** How to call `new`, with every kind's sections (`*` required) and every family's labels. */
export function usage(config) {
    const flags = config.families.map((f) => `--${f.name} <${f.name}>${f.count === "some" ? "…" : ""}`).join(" ");
    const kinds = config.kinds.map((k) => `  ${k.id}: ${k.sections.map((s) => `--${s.id}${s.required ? "*" : ""}`).join(" ")}`);
    const labels = config.families.map((f) => `  ${f.name}: ${f.values.map((v) => v.value).join(", ")}`);
    return [
        `Usage: agent-harness issues new <kind> --title "<title>" [--parent <number>] ${flags} --<section>="<text>"…`,
        `  --filed-by <${WHO}> [--owner-asked] [--dry-run]`,
        `Every kind but ${config.parentKind} needs --parent. A repeatable flag is given once per value. Write a section`,
        'as --<section>="<text>", with the =, so text that starts with a dash ("- [ ] …") is read as text.',
        `--filed-by names who files the issue, a ${WHO} value. Filed on its own, without --owner-asked, an issue gets the`,
        `${config.triage} status, so --status may be left out, and counts against the limit of ${config.limits.issues} in`,
        `${config.limits.hours} hours.`,
        "Kinds and their sections (* required):",
        ...kinds,
        "Labels:",
        ...labels,
    ].join("\n");
}
/** Reads the parsed arguments into a draft; throws an Error that says what is wrong with them. */
export function draftFrom({ values, positionals }, config) {
    const ids = sectionIds(config);
    const kind = config.kinds.find((k) => k.id === positionals[0]);
    if (!kind || positionals.length !== 1)
        throw new Error(`name one kind: ${config.kinds.map((k) => k.id).join(", ")}`);
    const foreign = ids.filter((id) => values[id] !== undefined && !kind.sections.some((s) => s.id === id));
    if (foreign.length)
        throw new Error(`a ${kind.id} has no ${foreign.map((id) => `--${id}`).join(", ")}`);
    const title = String(values.title ?? "").trim();
    if (!title)
        throw new Error("give the issue a --title");
    const parent = values.parent === undefined ? null : Number(values.parent);
    if (parent !== null && !(Number.isInteger(parent) && parent > 0))
        throw new Error("--parent takes an issue number");
    const who = String(values["filed-by"] ?? "");
    const whos = family(config, WHO)?.values.map((v) => v.value) ?? [];
    if (!whos.includes(who))
        throw new Error(`name who files it: --filed-by ${whos.join(" | ")}`);
    const labels = [
        labelName(config, config.kindFamily.name, kind.id),
        ...config.families.flatMap((f) => (values[f.name] ?? []).map((v) => labelName(config, f.name, v))),
    ];
    const text = Object.fromEntries(kind.sections.map((s) => [s.id, String(values[s.id] ?? "")]));
    const issue = { number: 0, title, body: renderBody(kind.sections, text), labels, parent: null };
    const filer = { who, ownerAsked: values["owner-asked"] === true };
    return { issue, parent, filer, dryRun: values["dry-run"] === true };
}
