import { MARKER } from "../domain/live-note.js";
import { treeLines } from "../domain/tree.js";
export const showTree = (tracker, config) => ({
    ok: true,
    lines: treeLines(tracker.openIssues(MARKER), config),
});
