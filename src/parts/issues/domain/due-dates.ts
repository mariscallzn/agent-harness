/**
 * The daily run's warning about due dates (spec §3, `check --live`): an issue whose `date` section holds a day
 * `warnDays` days away or fewer, or past. Today comes in from the clock. Pure.
 */
import { parseBody } from "./body.ts";
import type { IssuesConfig } from "./config.ts";
import type { Issue } from "./issue.ts";
import { kindOf } from "./labels.ts";
import { dayOf } from "./section-format.ts";

const DAY = 24 * 60 * 60 * 1000;

/** Whole days from today (UTC) to `day`: 0 today, negative when past. */
const daysFrom = (now: Date, day: Date): number =>
  Math.round((day.getTime() - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / DAY);

const when = (days: number): string =>
  days === 0 ? "today" : days > 0 ? `in ${days} day${days > 1 ? "s" : ""}` : `${-days} day${days < -1 ? "s" : ""} ago`;

/** One line for each date section due within its warning days or past, issue by issue. */
export function dueLines(issues: Issue[], config: IssuesConfig, now: Date): string[] {
  return issues.flatMap((issue) => {
    const body = parseBody(issue.body);
    return (kindOf(issue.labels, config)?.sections ?? []).flatMap((s) => {
      const day = s.date ? dayOf(body.get(s.label) ?? "") : null;
      if (!s.date || !day) return [];
      const days = daysFrom(now, day);
      if (days > s.date.warnDays) return [];
      return [`#${issue.number} ${issue.title}: "${s.label}" is ${body.get(s.label)}, ${when(days)}`];
    });
  });
}
