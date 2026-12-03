/** The rules' ids, in the order the rules run. */
export const RULE_IDS = ["labels", "stray-labels", "sections", "section-format", "parent", "title", "secrets"];
/** Is the rules file a link (the house preset's) rather than a file in the project? */
export const isLink = (rulesFile) => /^https:\/\//.test(rulesFile);
/** Where a rule is written: the rules file and the sentence quoted from it. */
export const quoted = (config, rule) => `${config.rulesFile}: "${config.sentences[rule]}"`;
/** The rules file as Markdown names it: a link as a link, a file as code. */
export const rulesNamed = (config) => isLink(config.rulesFile) ? `[the issue rules](${config.rulesFile})` : `\`${config.rulesFile}\``;
/** A finding as one line a person reads. */
export const findingLine = (f) => `${f.why}. ${f.source}. Fix: ${f.fix}.`;
