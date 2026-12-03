export const fromReport = (r) => ({ code: r.ok ? 0 : 1, lines: r.lines });
/** A command called wrongly: what's wrong, then how to call it. */
export const misuse = (why, usage) => ({ code: 2, lines: [why, "", usage] });
