/**
 * Whether a new issue repeats an open one (spec §3, `new`, step 4): two titles match when they are equal after
 * lower-casing, making every character that isn't a letter or a digit a space, and collapsing spaces. Pure.
 */

/** An open issue as the duplicate match sees it. */
export type Titled = { number: number; title: string; url: string };

/** The title as it is compared: `Fix: the Login page!` reads `fix the login page`. */
export const comparable = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** The open issue whose title matches, or null when none does; a title of no letters or digits matches none. */
export const duplicateOf = (title: string, open: Titled[]): Titled | null =>
  comparable(title) ? (open.find((o) => comparable(o.title) === comparable(title)) ?? null) : null;
