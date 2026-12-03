/**
 * The shapes a secret takes, in one list (spec §2, rule 7): a private key block, tokens in known formats, and a card
 * number, 13 to 19 digits with spaces or dashes allowed between them that pass the Luhn check, a `YYYY-MM-DD` date
 * never being part of one. A token's prefix counts
 * only when a letter or digit follows it, so text that names the format isn't a secret, and it may follow anything but
 * a letter or digit (`MY_KEY_AKIA…` counts). An account number can't be told from other numbers, so the house preset's
 * rule in words covers it. Also the text with every secret blanked, for what the tool writes. Pure.
 */

/** A shape: what it is called in a finding, and the pattern that finds it. */
type Shape = { name: string; pattern: RegExp };
/** Where a secret sits in a text, and what it is. */
type Found = { name: string; start: number; end: number };

const START = "(?<![A-Za-z0-9])";
const shape = (name: string, source: string): Shape => ({ name, pattern: new RegExp(source, "g") });

export const SHAPES: Shape[] = [
  shape("a private key", "-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----"),
  shape("a GitHub token", `${START}gh[pousr]_[A-Za-z0-9]{36,}`),
  shape("a GitHub token", `${START}github_pat_[A-Za-z0-9_]{22,}`),
  shape("a Slack token", `${START}xox[abprs]-[A-Za-z0-9][A-Za-z0-9-]*`),
  shape("an AWS access key", `${START}AKIA[A-Z0-9]{16}(?![A-Z0-9])`),
  shape("a Stripe key", `${START}[sr]k_(?:live|test)_[A-Za-z0-9]+`),
  shape("an OpenAI or Anthropic key", `${START}sk-(?=[A-Za-z0-9_-]*\\d)[A-Za-z0-9_-]{20,}`),
  shape("a JSON web token", `${START}eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+`),
];

/** Runs of digit groups joined by spaces or dashes; a card number is any 13 to 19 digits of whole groups in one. */
const RUN = /\d+(?:[ -]+\d+)*/g;
/** A `YYYY-MM-DD` date, which is never part of a card number. */
const DATE = /(?<!\d)\d{4}-\d{2}-\d{2}(?!\d)/g;

/** Does this run of digits pass the Luhn check? */
function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[digits.length - 1 - i]) * (i % 2 ? 2 : 1);
    sum += d > 9 ? d - 9 : d;
  }
  return sum % 10 === 0;
}

/** The card numbers in one run: every stretch of whole groups holding 13 to 19 digits that passes Luhn. */
function cardsIn(run: string, at: number): Found[] {
  const groups = [...run.matchAll(/\d+/g)].map((m) => ({
    digits: m[0],
    start: at + m.index,
    end: at + m.index + m[0].length,
  }));
  return groups.flatMap((first, i) => {
    let digits = "";
    return groups.slice(i).flatMap((last) => {
      digits += last.digits;
      const card = digits.length >= 13 && digits.length <= 19 && luhn(digits);
      return card ? [{ name: "a card number", start: first.start, end: last.end }] : [];
    });
  });
}

/** Every secret in the text, where it sits. */
function found(text: string): Found[] {
  const tokens = SHAPES.flatMap((s) =>
    [...text.matchAll(s.pattern)].map((m) => ({ name: s.name, start: m.index, end: m.index + m[0].length })),
  );
  const undated = text.replace(DATE, (date) => "x".repeat(date.length)); // kept in place, so a run stops at a date
  return [...tokens, ...[...undated.matchAll(RUN)].flatMap((m) => cardsIn(m[0], m.index))];
}

/** The kinds of secret the text holds, each named once, in the list's order and a card number last. */
export const secretsIn = (text: string): string[] => [...new Set(found(text).map((f) => f.name))];

/** The text with every secret in it replaced by `[secret]`. */
export function redacted(text: string): string {
  const spans = found(text).sort((a, b) => a.start - b.start);
  let out = "";
  let at = 0;
  for (const s of spans) {
    if (s.end <= at) continue;
    out += `${text.slice(at, Math.max(at, s.start))}[secret]`;
    at = s.end;
  }
  return out + text.slice(at);
}
