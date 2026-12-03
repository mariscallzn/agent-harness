import { RULE_IDS } from "./finding.js";
export const DEFAULT_KNOWN_DEBT = ".github/issues-known-debt.json";
export const debtPath = (config) => config.knownDebt ?? DEFAULT_KNOWN_DEBT;
export const debtKey = (d) => `${d.issue} ${d.rule}`;
const isDebt = (d) => typeof d === "object" &&
    d !== null &&
    Number.isInteger(d.issue) &&
    RULE_IDS.includes(d.rule);
/** The file's entries; none when it is missing. Throws an Error naming the file when it isn't such an array. */
export function parseDebt(text, path) {
    if (text === null)
        return [];
    let entries;
    try {
        entries = JSON.parse(text);
    }
    catch {
        throw new Error(`${path} is not JSON; it holds an array of { "issue": <number>, "rule": "<rule id>" }`);
    }
    if (Array.isArray(entries) && entries.every(isDebt))
        return entries.map(({ issue, rule }) => ({ issue, rule }));
    throw new Error(`${path} must be an array of { "issue": <number>, "rule": "<rule id>" }; rule ids: ${RULE_IDS.join(", ")}`);
}
/** The file's text for these entries: each once, sorted by issue then rule, one per line. */
export function debtText(entries) {
    const unique = [...new Map(entries.map((d) => [debtKey(d), d])).values()];
    unique.sort((a, b) => a.issue - b.issue || (a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : 0));
    const lines = unique.map((d) => `  { "issue": ${d.issue}, "rule": "${d.rule}" }`);
    return lines.length ? `[\n${lines.join(",\n")}\n]\n` : "[]\n";
}
/** The entries that no longer occur, among those about the judged issues (every issue when `judged` is null). */
export function staleDebt(debt, found, judged) {
    const now = new Set(found.map(debtKey));
    return debt.filter((d) => (judged === null || judged.includes(d.issue)) && !now.has(debtKey(d)));
}
