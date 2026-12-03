/**
 * The limit on how many issues one filer creates on its own (spec §3, `new`, step 5): the issues created within the
 * window whose last line is this filer's `on its own.` line, counted from GitHub so the limit holds across sessions
 * and machines. An issue the owner asked for is never refused. The clock's time comes in. Pure.
 */
import type { IssuesConfig } from "./config.ts";
/** An issue as the limit sees it: when it was created and its body, whose last line names its filer. */
export type Created = {
    number: number;
    created: Date;
    body: string;
};
/** Where a filer stands: how many it filed on its own in the window, the most it may, and when a place frees up. */
export type Standing = {
    who: string;
    count: number;
    max: number;
    hours: number;
    freesAt: Date | null;
};
/** When the window that ends now began: the issues created since then count. */
export declare const windowStart: (config: IssuesConfig, now: Date) => Date;
/** Where `who` stands, from the issues created in the window (others are left out). */
export declare function standing(who: string, recent: Created[], config: IssuesConfig, now: Date): Standing;
/** Would one more issue go over the limit? */
export declare const atLimit: (s: Standing) => boolean;
/** The count against the limit, as a line. */
export declare const standingLine: (s: Standing) => string;
/** Why `new` refuses, and what to do instead so nothing is lost. */
export declare const refusalLines: (s: Standing) => string[];
