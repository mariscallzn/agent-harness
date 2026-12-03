/** Tests of `agent-harness issues new` (spec §3, `new`, the kept and changed steps). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderBody } from "../../../../src/parts/issues/domain/body.ts";
import type { Draft } from "../../../../src/parts/issues/domain/draft.ts";
import { allLabels } from "../../../../src/parts/issues/domain/labels.ts";
import { newIssue } from "../../../../src/parts/issues/use-cases/new-issue.ts";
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
const taskOne = (): FakeIssue => ({
  ...umbrella(),
  number: 2,
  title: "Task",
  body: TASK_BODY,
  labels: TASK,
  parent: { number: 1, labels: UMBRELLA },
});
const draft = (over: Partial<Draft> = {}): Draft => ({
  issue: { number: 0, title: "Add the search box", body: TASK_BODY, labels: TASK, parent: null },
  parent: 1,
  dryRun: false,
  ...over,
});
const setup = (drop: string[] = []) => fakeTracker([umbrella(), taskOne()], labelsOf(allLabels(ISSUES)), drop);

test("creates the issue with its labels and parent in one call, reads it back, and prints its number and link", () => {
  const { tracker, writes, issues } = setup();
  assert.deepEqual(newIssue(draft(), ISSUES, tracker), {
    ok: true,
    lines: ["created #3: https://example.test/issues/3"],
  });
  assert.deepEqual(writes, ["create Add the search box under 101"]);
  assert.deepEqual(issues.at(-1)!.parent, { number: 1, labels: UMBRELLA });
});

test("a draft that breaks a rule is refused before anything is sent, the parent taken to be of the parent kind", () => {
  const { tracker, writes } = setup();
  const body = renderBody(ISSUES.kinds[1]!.sections, { what: "x" });
  const r = newIssue(draft({ issue: { ...draft().issue, title: "Bug: x", body }, parent: null }), ISSUES, tracker);
  assert.equal(r.ok, false);
  assert.deepEqual(
    r.lines.map((l) => l.split(". ")[0]),
    [
      'the new issue leaves "Definition of done" empty, which kind task requires',
      "the new issue has no parent",
      'the new issue\'s title "Bug: x" starts with a prefix',
    ],
  );
  assert.match(r.lines[1]!, /^the new issue has no parent\. docs\/issue-rules\.md: ".*"\. Fix: add it as a sub-issue/);
  assert.deepEqual(writes, []);
});

test("after the parent is looked up, the draft is judged again with the parent's real kind", () => {
  const { tracker, writes } = setup();
  const r = newIssue(draft({ parent: 2 }), ISSUES, tracker);
  assert.equal(r.ok, false);
  assert.match(r.lines[0]!, /^the new issue's parent #2 is of kind task, not umbrella\./);
  assert.deepEqual(writes, []);
});

test("--dry-run prints the title, labels, parent and body, and sends nothing", () => {
  const { tracker, writes } = setup();
  const r = newIssue(draft({ dryRun: true }), ISSUES, tracker);
  assert.deepEqual(r.lines.slice(0, 5), [
    "Dry run: nothing sent.",
    "Title: Add the search box",
    `Labels: ${TASK.join(", ")}`,
    "Parent: #1 (its kind is checked when the issue is created)",
    "",
  ]);
  assert.equal(r.lines[5], TASK_BODY.trimEnd());
  assert.deepEqual(writes, []);
});

test("a label GitHub doesn't have stops it before creating", () => {
  const { tracker, writes } = fakeTracker(
    [umbrella()],
    labelsOf(allLabels(ISSUES)).filter((l) => l.name !== "who:claude"),
  );
  assert.deepEqual(newIssue(draft(), ISSUES, tracker).lines, [
    "GitHub has no label who:claude: run `agent-harness issues labels-sync`",
  ]);
  assert.deepEqual(writes, []);
});

test("GitHub may drop a label or the parent silently, so the issue is read back and that fails", () => {
  const r = newIssue(draft(), ISSUES, setup(["who:claude", "parent"]).tracker);
  assert.deepEqual(r, {
    ok: false,
    lines: ["created #3 (https://example.test/issues/3), but GitHub dropped who:claude, parent #1"],
  });
});
