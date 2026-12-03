/** How a command ends: its exit code (0 done, 1 refused or failed, 2 misused) and the lines it prints. */
import type { Report } from "../parts/issues/domain/report.ts";

export type Exit = { code: 0 | 1 | 2; lines: string[] };

export const fromReport = (r: Report): Exit => ({ code: r.ok ? 0 : 1, lines: r.lines });

/** A command called wrongly: what's wrong, then how to call it. */
export const misuse = (why: string, usage: string): Exit => ({ code: 2, lines: [why, "", usage] });
