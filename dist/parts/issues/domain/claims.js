import { labelName, STATUS } from "./labels.js";
import { HOUR } from "./time.js";
/** The claim's label: `status:in-progress`, say. */
export const claimLabel = (config) => labelName(config, STATUS, config.claim.value);
/** When the claimed issue last saw activity, or null when nothing shows it. `marker`: the live check's comments. */
export function lastActivity(activity, config, marker) {
    const claimed = activity.labeled.filter((e) => e.label === claimLabel(config)).map((e) => e.at);
    const talked = activity.comments.filter((c) => !c.body.startsWith(marker)).map((c) => c.at);
    const times = [...claimed, ...talked].map((d) => d.getTime());
    return times.length ? new Date(Math.max(...times)) : null;
}
/** The warning line for a claimed issue, or null when its claim is fresh. */
export function staleLine(issue, last, config, now) {
    const quiet = last ? now.getTime() - last.getTime() : Infinity;
    if (quiet <= config.claim.staleHours * HOUR)
        return null;
    const since = last ? `for ${Math.floor(quiet / HOUR)} hours` : "on record";
    return `#${issue.number} ${issue.title}: claimed (\`${claimLabel(config)}\`) with no activity ${since}; likely abandoned`;
}
