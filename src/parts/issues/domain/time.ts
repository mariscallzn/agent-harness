/** Lengths of time in milliseconds, and a time's day in UTC: what the limit, claims and due dates count with. Pure. */
export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;

/** Midnight UTC of the day `time` falls on. */
export const utcDay = (time: Date): Date =>
  new Date(Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), time.getUTCDate()));
