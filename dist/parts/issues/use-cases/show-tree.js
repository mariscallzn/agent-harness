import { MARKER } from "../domain/live-note.js";
import { treeLines } from "../domain/tree.js";
export const showTree = (tracker, config, since) => ({
    ok: true,
    lines: treeLines(tracker.openIssues(MARKER), config, since),
});
