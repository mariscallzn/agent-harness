import { isLink } from "./finding.js";
const flat = (s) => s.replace(/\s+/g, " ").trim();
/** What is wrong with the quoted sentences, given the rules file's text (null when the file is missing). */
export function sentenceProblems(config, text) {
    if (isLink(config.rulesFile))
        return [];
    if (text === null)
        return [`rulesFile: \`${config.rulesFile}\` is missing; write it, or name the file that states the rules`];
    const words = flat(text);
    return Object.entries(config.sentences)
        .filter(([, quote]) => !words.includes(flat(quote)))
        .map(([rule, quote]) => `sentences.${rule}: "${quote}" is not in \`${config.rulesFile}\`; quote it as written there`);
}
