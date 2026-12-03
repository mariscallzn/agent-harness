/**
 * The shapes a secret takes, in one list (spec §2, rule 7): a private key block, tokens in known formats, and a card
 * number, 13 to 19 digits with spaces or dashes allowed between them that pass the Luhn check, a `YYYY-MM-DD` date
 * never being part of one. A token's prefix counts
 * only when a letter or digit follows it, so text that names the format isn't a secret, and it may follow anything but
 * a letter or digit (`MY_KEY_AKIA…` counts). An account number can't be told from other numbers, so the house preset's
 * rule in words covers it. Also the text with every secret blanked, for what the tool writes. Pure.
 */
/** A shape: what it is called in a finding, and the pattern that finds it. */
type Shape = {
    name: string;
    pattern: RegExp;
};
export declare const SHAPES: Shape[];
/** The kinds of secret the text holds, each named once, in the list's order and a card number last. */
export declare const secretsIn: (text: string) => string[];
/** The text with every secret in it replaced by `[secret]`. */
export declare function redacted(text: string): string;
export {};
