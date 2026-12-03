/** What the issues part needs to know the time: the limit's window, stale claims and due dates. The system clock implements it. */
export type Clock = {
    now(): Date;
};
