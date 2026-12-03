/** Tests of `agent-harness issues tree [--since <date>]` (spec §3, `tree`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { showTree } from "../../../../src/parts/issues/use-cases/show-tree.ts";
import { GOAL_BODY, ISSUES, UMBRELLA } from "../../../fixtures/issues-config.ts";
import { fakeTracker } from "../../../fixtures/fake-tracker.ts";

test("prints the open issues as a tree and writes nothing", () => {
  const { tracker, writes } = fakeTracker(
    [{ number: 1, title: "Launch", body: GOAL_BODY, labels: UMBRELLA, parent: null, note: null }],
    [],
  );
  assert.deepEqual(showTree(tracker, ISSUES, null), {
    ok: true,
    lines: ["#1 Launch  [umbrella · recipes · ready · P1 · owner]"],
  });
  assert.deepEqual(showTree(tracker, ISSUES, new Date("2026-12-02T00:00:00Z")).lines, [
    "No open issues created since then.",
  ]);
  assert.deepEqual(writes, []);
});
