/**
 * The daily run's warning about likely abandoned claims (spec §3, `check --live`): an issue with the `claim` status
 * and no activity for longer than the claim's hours. Activity is the latest of the event that added the claim status
 * and any comment that isn't the live check's own. The clock's time comes in. Pure.
 */
import type { IssuesConfig } from "./config.ts";
import type { Issue } from "./issue.ts";
import { labelName, STATUS } from "./labels.ts";

/** What happened on an issue: each label added, and each comment, with when. */
export type Activity = { labeled: Array<{ label: string; at: Date }>; comments: Array<{ body: string; at: Date }> };

const HOUR = 60 * 60 * 1000;

/** The claim's label: `status:in-progress`, say. */
export const claimLabel = (config: IssuesConfig): string => labelName(config, STATUS, config.claim.value);

/** When the claimed issue last saw activity, or null when nothing shows it. `marker`: the live check's comments. */
export function lastActivity(activity: Activity, config: IssuesConfig, marker: string): Date | null {
  const claimed = activity.labeled.filter((e) => e.label === claimLabel(config)).map((e) => e.at);
  const talked = activity.comments.filter((c) => !c.body.startsWith(marker)).map((c) => c.at);
  const times = [...claimed, ...talked].map((d) => d.getTime());
  return times.length ? new Date(Math.max(...times)) : null;
}

/** The warning line for a claimed issue, or null when its claim is fresh. */
export function staleLine(issue: Issue, last: Date | null, config: IssuesConfig, now: Date): string | null {
  const hours = last ? Math.floor((now.getTime() - last.getTime()) / HOUR) : Infinity;
  if (hours <= config.claim.staleHours) return null;
  const since = last ? `for ${hours} hours` : "on record";
  return `#${issue.number} ${issue.title}: claimed (\`${claimLabel(config)}\`) with no activity ${since}; likely abandoned`;
}
