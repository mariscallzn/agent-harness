/** Tests of `agent-harness issues check --live` (spec §3, `check --live`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { allLabels } from "../../../../src/parts/issues/domain/labels.ts";
import { MARKER } from "../../../../src/parts/issues/domain/live-note.ts";
import { checkLive } from "../../../../src/parts/issues/use-cases/check-live.ts";
import { GOAL_BODY, ISSUES, TASK, TASK_BODY, UMBRELLA } from "../../../fixtures/issues-config.ts";
import { fakeTracker, labelsOf, type FakeIssue } from "../../../fixtures/fake-tracker.ts";

const umbrella = (): FakeIssue => ({
  number: 1,
  title: "Launch",
  body: GOAL_BODY,
  labels: UMBRELLA,
  parent: null,
  note: null,
});
const task = (n: number, over: Partial<FakeIssue> = {}): FakeIssue => ({
  number: n,
  title: `Task ${n}`,
  body: TASK_BODY,
  labels: TASK,
  parent: { number: 1, labels: UMBRELLA },
  note: null,
  ...over,
});
const LABELS = labelsOf(allLabels(ISSUES));

test("comments once on a broken issue, keeps the comment current, says when it's fixed, and fails while broken", () => {
  const { tracker, writes, issues } = fakeTracker([umbrella(), task(2, { title: "Bug: it broke" }), task(3)], LABELS);
  const first = checkLive(tracker, ISSUES, null);
  assert.deepEqual(first, {
    ok: false,
    lines: [
      "#2 Bug: it broke",
      '  #2\'s title "Bug: it broke" starts with a prefix. Fix: drop the prefix; the kind is a label.',
      "1 issue with rule breaks",
    ],
  });
  assert.deepEqual(writes, ["add note on #2"]);
  assert.ok(issues[1]!.note!.body.startsWith(`${MARKER}\nThis issue breaks a rule of`));
  checkLive(tracker, ISSUES, null);
  assert.equal(writes.length, 1, "the same findings write nothing");
  issues[1]!.title = "It broke";
  assert.deepEqual(checkLive(tracker, ISSUES, null), { ok: true, lines: ["every rule holds"] });
  assert.deepEqual(writes, ["add note on #2", "edit note on #2"]);
  assert.match(issues[1]!.note!.body, /keeps every rule .* now/);
});

test("an issue event judges that issue alone, and leaves one that only lacks a label or parent to the daily run", () => {
  const { tracker, writes, issues } = fakeTracker(
    [umbrella(), task(2, { parent: null, labels: TASK.slice(0, 4) }), task(3, { title: "Bug: x" })],
    LABELS,
  );
  assert.deepEqual(checkLive(tracker, ISSUES, 2), { ok: true, lines: ["every rule holds"] });
  assert.deepEqual(writes, []);
  const daily = checkLive(tracker, ISSUES, null);
  assert.equal(daily.lines.at(-1), "2 issues with rule breaks");
  assert.match(issues[1]!.note!.body, /no who label[\s\S]*no parent/);
  assert.equal(checkLive(tracker, ISSUES, 2).ok, false, "once commented, an event keeps the comment whole");
  assert.deepEqual(checkLive(tracker, ISSUES, 9).lines, [
    "#9 is closed or doesn't exist: not judged",
    "every rule holds",
  ]);
});

test("closed issues are never judged", () => {
  const { tracker, writes } = fakeTracker([umbrella(), task(2, { title: "Bug: x", open: false })], LABELS);
  assert.equal(checkLive(tracker, ISSUES, null).ok, true);
  assert.deepEqual(writes, []);
});

test("the daily run reports the changes the label sync would make; an issue event doesn't look", () => {
  const extra = [
    ...LABELS,
    { name: "bug", color: "d73a4a", description: "" },
    { name: "security", color: "ee0701", description: "" },
  ];
  const { tracker } = fakeTracker([umbrella()], extra);
  assert.deepEqual(checkLive(tracker, ISSUES, null).lines, [
    "GitHub's labels differ from the config; `agent-harness issues labels-sync` (with the owner's go) would:",
    "  delete bug",
    "every rule holds",
  ]);
  assert.deepEqual(checkLive(tracker, ISSUES, 1).lines, ["every rule holds"]);
});
