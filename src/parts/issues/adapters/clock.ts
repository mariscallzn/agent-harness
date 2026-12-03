/** The system clock: the only place the issues part reads the time (decision 0008). */
import type { Clock } from "../ports/clock.ts";

export const systemClock: Clock = { now: () => new Date() };
