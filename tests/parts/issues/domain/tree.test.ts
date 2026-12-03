/** Tests of the issue tree (spec §3, `tree`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Issue } from "../../../../src/parts/issues/domain/issue.ts";
import { treeLines } from "../../../../src/parts/issues/domain/tree.ts";
import { GOAL_BODY, ISSUES, TASK, TASK_BODY, UMBRELLA } from "../../../fixtures/issues-config.ts";

test("each umbrella with the issues under it, then the issues under no open one, with labels and rule breaks", () => {
  const issues: Issue[] = [
    { number: 1, title: "Launch", body: GOAL_BODY, labels: UMBRELLA, parent: null },
    {
      number: 2,
      title: "Banner",
      body: TASK_BODY,
      labels: [...TASK, "area:search"],
      parent: { number: 1, labels: UMBRELLA },
    },
    { number: 3, title: "Stray", body: TASK_BODY, labels: TASK.slice(0, 3), parent: null },
    { number: 4, title: "Under a closed one", body: TASK_BODY, labels: TASK, parent: { number: 9, labels: UMBRELLA } },
  ];
  assert.deepEqual(treeLines(issues, ISSUES), [
    "#1 Launch  [umbrella · recipes · ready · P1 · owner]",
    "  #2 Banner  [task · recipes,search · ready · P2 · claude]",
    "Under no open umbrella:",
    "  #3 Stray  [task · recipes · ready · ? · ?]  ! 3 rule breaks",
    "  #4 Under a closed one  [task · recipes · ready · P2 · claude]  (parent #9)",
  ]);
  assert.deepEqual(treeLines([], ISSUES), ["No open issues."]);
});
