/** Where a rule is written: the rules file and the sentence quoted from it. */
export const quoted = (config, rule) => `${config.rulesFile}: "${config.sentences[rule]}"`;
/** A finding as one line a person reads. */
export const findingLine = (f) => `${f.why}. ${f.source}. Fix: ${f.fix}.`;
