/**
 * Tells a slow run from a stuck one (spec §3, `check --live`): wraps the function that calls GitHub, and before a call
 * says how many are done when nothing was said for `QUIET_MS`. A run that ends sooner says nothing.
 */
import type { Clock } from "../ports/clock.ts";

/** Well under the 10 seconds the spec allows between lines, so one slow call (over 5 seconds, at times) still fits. */
const QUIET_MS = 2_000;

export function withProgress<A extends unknown[], R>(
  call: (...args: A) => R,
  clock: Clock,
  say: (line: string) => void,
): (...args: A) => R {
  let done = 0;
  let last = clock.now().getTime();
  return (...args) => {
    const now = clock.now().getTime();
    if (now - last >= QUIET_MS) {
      say(`still running: ${done} GitHub calls done`);
      last = now;
    }
    const result = call(...args);
    done++;
    return result;
  };
}
