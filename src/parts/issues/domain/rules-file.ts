/**
 * Whether the project's rules file still says what its findings quote (spec §1, `rulesFile` and `sentences`): a
 * quoted sentence no longer in the file fails the check. Whitespace and line breaks don't count. A link (the house
 * preset's) isn't read: the harness's own tests hold the sentences at the link. Pure.
 */
import type { IssuesConfig, Sentences } from "./config.ts";
import { isLink } from "./finding.ts";

const flat = (s: string): string => s.replace(/\s+/g, " ").trim();

/** What is wrong with the quoted sentences, given the rules file's text (null when the file is missing). */
export function sentenceProblems(config: IssuesConfig, text: string | null): string[] {
  if (isLink(config.rulesFile)) return [];
  if (text === null)
    return [`rulesFile: \`${config.rulesFile}\` is missing; write it, or name the file that states the rules`];
  const words = flat(text);
  return (Object.entries(config.sentences) as Array<[keyof Sentences, string]>)
    .filter(([, quote]) => !words.includes(flat(quote)))
    .map(
      ([rule, quote]) => `sentences.${rule}: "${quote}" is not in \`${config.rulesFile}\`; quote it as written there`,
    );
}
