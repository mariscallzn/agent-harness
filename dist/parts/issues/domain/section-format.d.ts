/**
 * The format a section may require (spec §1, `items` and `date`; spec §2, rule 4): a checklist whose every non-empty
 * line is a `- [ ] ` or `- [x] ` item, each item's text matching the section's pattern when it has one; or one date,
 * `YYYY-MM-DD`, that names a real day. Pure.
 */
import type { Section } from "./config.ts";
/** Does the pattern match the text? Tested without the state a `g` or `y` flag keeps between calls. */
export declare const matches: (pattern: RegExp, text: string) => boolean;
/** The day a `YYYY-MM-DD` text names, at midnight UTC, or null when it isn't one or names no real day. */
export declare function dayOf(text: string): Date | null;
/** How a filled section's text breaks its format, and the fix; null when it keeps it or has none. */
export declare function formatProblem(text: string, section: Section): {
    what: string;
    fix: string;
} | null;
