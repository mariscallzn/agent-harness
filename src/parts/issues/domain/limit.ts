/**
 * The limit on how many issues one filer creates on its own (spec §3, `new`, step 5): the issues created within the
 * window whose last line is this filer's `on its own.` line, counted from GitHub so the limit holds across sessions
 * and machines. An issue the owner asked for is never refused. The clock's time comes in. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import { filerOf } from "./filer.ts";
import { HOUR } from "./time.ts";

/** An issue as the limit sees it: when it was created and its body, whose last line names its filer. */
export type Created = { number: number; created: Date; body: string };
/** Where a filer stands: how many it filed on its own in the window, the most it may, and when a place frees up. */
export type Standing = { who: string; count: number; max: number; hours: number; freesAt: Date | null };

/** When the window that ends now began: the issues created since then count. */
export const windowStart = (config: IssuesConfig, now: Date): Date =>
  new Date(now.getTime() - config.limits.hours * HOUR);

/** Where `who` stands, from the issues created in the window (others are left out). */
export function standing(who: string, recent: Created[], config: IssuesConfig, now: Date): Standing {
  const { issues: max, hours } = config.limits;
  const from = windowStart(config, now).getTime();
  const own = (body: string): boolean => {
    const filer = filerOf(body);
    return filer?.who === who && !filer.ownerAsked;
  };
  const counted = recent
    .filter((i) => i.created.getTime() >= from && own(i.body))
    .map((i) => i.created.getTime())
    .sort((a, b) => a - b);
  const frees = counted.length >= max ? counted[counted.length - max]! + hours * HOUR : null;
  return { who, count: counted.length, max, hours, freesAt: frees === null ? null : new Date(frees) };
}

/** Would one more issue go over the limit? */
export const atLimit = (s: Standing): boolean => s.count >= s.max;

/** The count against the limit, as a line. */
export const standingLine = (s: Standing): string =>
  `Limit: ${s.who} has filed ${s.count} of ${s.max} issues on its own in the last ${s.hours} hours`;

/** Why `new` refuses, and what to do instead so nothing is lost. */
export const refusalLines = (s: Standing): string[] => [
  `Refused: ${s.who} has filed ${s.count} of ${s.max} issues on its own in the last ${s.hours} hours.`,
  `The window frees up at ${s.freesAt?.toISOString() ?? "once older issues leave it"}. Until then, list what you`,
  "would have filed in a comment on the issue you hold, so nothing is lost.",
];
