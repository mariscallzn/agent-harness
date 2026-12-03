/**
 * The shapes a secret takes, in one list (spec §2, rule 7): a private key block, tokens in known formats, and a card
 * number, 13 to 19 digits with spaces or dashes allowed between them that pass the Luhn check. A token's prefix counts
 * only when a letter or digit follows it, so text that names the format isn't a secret. An account number can't be
 * told from other numbers, so the house preset's rule in words covers it. Pure.
 */

/** A shape: what it is called in a finding, and the pattern that finds it. */
type Shape = { name: string; pattern: RegExp };

export const SHAPES: Shape[] = [
  { name: "a private key", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: "a GitHub token", pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}/ },
  { name: "a GitHub token", pattern: /\bgithub_pat_[A-Za-z0-9_]{22,}/ },
  { name: "a Slack token", pattern: /\bxox[abprs]-[A-Za-z0-9]/ },
  { name: "an AWS access key", pattern: /\bAKIA[A-Z0-9]{16}(?![A-Z0-9])/ },
  { name: "a Stripe key", pattern: /\b[sr]k_(?:live|test)_[A-Za-z0-9]/ },
  { name: "an OpenAI or Anthropic key", pattern: /\bsk-[A-Za-z0-9_-]{20,}/ },
  { name: "a JSON web token", pattern: /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/ },
];

/** 13 to 19 digits, one space or dash allowed between two, with no digit just before or after. */
const CARD = /(?<!\d)\d(?:[ -]?\d){12,18}(?![ -]?\d)/g;

/** Does this run of digits pass the Luhn check? */
function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[digits.length - 1 - i]) * (i % 2 ? 2 : 1);
    sum += d > 9 ? d - 9 : d;
  }
  return sum % 10 === 0;
}

/** The kinds of secret the text holds, each named once, in the list's order and a card number last. */
export function secretsIn(text: string): string[] {
  const found = SHAPES.filter((s) => s.pattern.test(text)).map((s) => s.name);
  const card = [...text.matchAll(CARD)].some((m) => luhn(m[0].replace(/[ -]/g, "")));
  return [...new Set([...found, ...(card ? ["a card number"] : [])])];
}
