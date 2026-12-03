/** Tests of the issue tree (spec §3, `tree`), and its morning view since a day. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Filed, Issue } from "../../../../src/parts/issues/domain/issue.ts";
import { treeLines } from "../../../../src/parts/issues/domain/tree.ts";
import { GOAL_BODY, ISSUES, TASK, TASK_BODY, UMBRELLA } from "../../../fixtures/issues-config.ts";

/** The issue, created at 09:00 UTC on this day. */
const on =
  (day: string) =>
  (issue: Issue): Filed => ({ ...issue, created: new Date(`${day}T09:00:00Z`) });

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
  assert.deepEqual(treeLines(issues.map(on("2026-12-01")), ISSUES), [
    "#1 Launch  [umbrella · recipes · ready · P1 · owner]",
    "  #2 Banner  [task · recipes,search · ready · P2 · claude]",
    "Under no open umbrella:",
    "  #3 Stray  [task · recipes · ready · ? · ?]  ! 3 rule breaks",
    "  #4 Under a closed one  [task · recipes · ready · P2 · claude]  (parent #9)",
  ]);
  assert.deepEqual(treeLines([], ISSUES), ["No open issues."]);
});

test("since a day, only the issues created on or after it, each with its filer", () => {
  const own = "\nFiled by claude with agent-harness, on its own.\n";
  const asked = "\nFiled by owner with agent-harness, asked by the owner.\n";
  const issues = [
    on("2026-11-20")({ number: 1, title: "Launch", body: GOAL_BODY, labels: UMBRELLA, parent: null }),
    on("2026-12-02")({
      number: 2,
      title: "New",
      body: TASK_BODY + own,
      labels: TASK,
      parent: { number: 1, labels: UMBRELLA },
    }),
    on("2026-12-01")({
      number: 3,
      title: "Old",
      body: TASK_BODY,
      labels: TASK,
      parent: { number: 1, labels: UMBRELLA },
    }),
    on("2026-12-03")({ number: 4, title: "Goal", body: GOAL_BODY + asked, labels: UMBRELLA, parent: null }),
    on("2026-12-02")({
      number: 5,
      title: "Hand",
      body: TASK_BODY,
      labels: TASK,
      parent: { number: 4, labels: UMBRELLA },
    }),
  ];
  assert.deepEqual(treeLines(issues, ISSUES, new Date("2026-12-02T00:00:00Z")), [
    "#4 Goal  [umbrella · recipes · ready · P1 · owner]  (filed by owner, asked by the owner)",
    "  #5 Hand  [task · recipes · ready · P2 · claude]  (filer unknown)",
    "Under no umbrella created since then:",
    "  #2 New  [task · recipes · ready · P2 · claude]  (parent #1)  (filed by claude on its own)",
  ]);
  assert.deepEqual(treeLines(issues, ISSUES, new Date("2026-12-04T00:00:00Z")), ["No open issues created since then."]);
});
