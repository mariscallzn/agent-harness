/** Tests of the limit on issues one filer creates on its own (spec §3, `new`, step 5). */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  atLimit,
  refusalLines,
  standing,
  standingLine,
  windowStart,
} from "../../../../src/parts/issues/domain/limit.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";

const NOW = new Date("2026-12-03T12:00:00Z");
const ago = (hours: number): Date => new Date(NOW.getTime() - hours * 3600_000);
const by = (who: string, how = "on its own") => `### What\n\nx\n\nFiled by ${who} with agent-harness, ${how}.\n`;
const issue = (number: number, hours: number, body = by("claude")) => ({ number, created: ago(hours), body });

test("the window ends now and began the limit's hours ago", () => {
  assert.deepEqual(windowStart(ISSUES, NOW), ago(12));
});

test("only this filer's own issues created inside the window count", () => {
  const recent = [
    issue(1, 12),
    issue(2, 13),
    issue(3, 1, by("claude", "asked by the owner")),
    issue(4, 1, by("owner")),
    issue(5, 1, "### What\n\nno filer line\n"),
    issue(6, 2),
  ];
  const s = standing("claude", recent, ISSUES, NOW);
  assert.deepEqual(s, { who: "claude", count: 2, max: 3, hours: 12, freesAt: null });
  assert.equal(atLimit(s), false);
  assert.equal(standingLine(s), "Limit: claude has filed 2 of 3 issues on its own in the last 12 hours");
});

test("at the limit, a place frees up when the issue that put it there leaves the window", () => {
  const s = standing("claude", [issue(1, 2), issue(2, 11), issue(3, 6), issue(4, 9)], ISSUES, NOW);
  assert.equal(s.count, 4);
  assert.equal(atLimit(s), true);
  assert.deepEqual(s.freesAt, new Date(ago(9).getTime() + 12 * 3600_000), "the second oldest of four, with room for 3");
  assert.deepEqual(refusalLines(s), [
    "Refused: claude has filed 4 of 3 issues on its own in the last 12 hours.",
    "The window frees up at 2026-12-03T15:00:00.000Z. Until then, list what you",
    "would have filed in a comment on the issue you hold, so nothing is lost.",
  ]);
});
