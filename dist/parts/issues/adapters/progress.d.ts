/**
 * Tells a slow run from a stuck one (spec §3, `check --live`): wraps the function that calls GitHub, and before a call
 * says how many are done when nothing was said for `QUIET_MS`. A run that ends sooner says nothing.
 */
import type { Clock } from "../ports/clock.ts";
export declare function withProgress<A extends unknown[], R>(call: (...args: A) => R, clock: Clock, say: (line: string) => void): (...args: A) => R;
