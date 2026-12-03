/** Lengths of time in milliseconds, and a time's day in UTC: what the limit, claims and due dates count with. Pure. */
export declare const HOUR: number;
export declare const DAY: number;
/** Midnight UTC of the day `time` falls on. */
export declare const utcDay: (time: Date) => Date;
