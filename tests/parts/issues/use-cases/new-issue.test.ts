/** Tests of `agent-harness issues new` (spec §3, `new`): every step, the filer, the duplicate and the limit included. */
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
/** A draft the owner asked for, so the filer's own steps change nothing unless a test says so. */
const draft = (over: Partial<Draft> = {}): Draft => ({
  issue: { number: 0, title: "Add the search box", body: TASK_BODY, labels: TASK, parent: null },
  parent: 1,
  filer: { who: "claude", ownerAsked: true },
  dryRun: false,
  ...over,
});
const own = { who: "claude", ownerAsked: false };
const NOW = new Date("2026-12-03T12:00:00Z");
const clock = { now: () => NOW };
const setup = (drop: string[] = [], more: FakeIssue[] = []) =>
  fakeTracker([umbrella(), taskOne(), ...more], labelsOf(allLabels(ISSUES)), drop);
/** An issue claude filed on its own, `hours` before now. */
const filed = (number: number, hours: number, line = "Filed by claude with agent-harness, on its own."): FakeIssue => ({
  ...taskOne(),
  number,
  title: `Earlier ${number}`,
  body: `${TASK_BODY}\n${line}\n`,
  created: new Date(NOW.getTime() - hours * 3600_000),
  open: false,
});

test("creates the issue with its labels and parent in one call, reads it back, and prints its number and link", () => {
  const { tracker, writes, issues } = setup();
  assert.deepEqual(newIssue(draft(), ISSUES, tracker, clock), {
    ok: true,
    lines: ["created #3: https://example.test/issues/3"],
  });
  assert.deepEqual(writes, ["create Add the search box under 101"]);
  assert.deepEqual(issues.at(-1)!.parent, { number: 1, labels: UMBRELLA });
});

test("a draft that breaks a rule is refused before anything is sent, the parent taken to be of the parent kind", () => {
  const { tracker, writes } = setup();
  const body = renderBody(ISSUES.kinds[1]!.sections, { what: "x" });
  const r = newIssue(
    draft({ issue: { ...draft().issue, title: "Bug: x", body }, parent: null }),
    ISSUES,
    tracker,
    clock,
  );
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
  const r = newIssue(draft({ parent: 2 }), ISSUES, tracker, clock);
  assert.equal(r.ok, false);
  assert.match(r.lines[0]!, /^the new issue's parent #2 is of kind task, not umbrella\./);
  assert.deepEqual(writes, []);
});

test("--dry-run prints the title, labels, parent and body, and sends nothing", () => {
  const { tracker, writes } = setup();
  const r = newIssue(draft({ dryRun: true }), ISSUES, tracker, clock);
  assert.deepEqual(r.lines.slice(0, 7), [
    "Dry run: nothing sent.",
    "Title: Add the search box",
    `Labels: ${TASK.join(", ")}`,
    "Parent: #1 (its kind is checked when the issue is created)",
    "Duplicate: none",
    "Limit: claude has filed 0 of 3 issues on its own in the last 12 hours; asked by the owner, so never refused",
    "",
  ]);
  assert.equal(r.lines[7], `${TASK_BODY}\nFiled by claude with agent-harness, asked by the owner.`);
  assert.deepEqual(writes, []);
});

test("a label GitHub doesn't have stops it before creating", () => {
  const { tracker, writes } = fakeTracker(
    [umbrella()],
    labelsOf(allLabels(ISSUES)).filter((l) => l.name !== "who:claude"),
  );
  assert.deepEqual(newIssue(draft(), ISSUES, tracker, clock).lines, [
    "GitHub has no label who:claude: run `agent-harness issues labels-sync`",
  ]);
  assert.deepEqual(writes, []);
});

test("GitHub may drop a label or the parent silently, so the issue is read back and that fails", () => {
  const r = newIssue(draft(), ISSUES, setup(["who:claude", "parent"]).tracker, clock);
  assert.deepEqual(r, {
    ok: false,
    lines: ["created #3 (https://example.test/issues/3), but GitHub dropped who:claude, parent #1"],
  });
});

test("filed on its own, the issue gets the filer's line last and the triage status in place of the one given", () => {
  const { tracker, issues } = setup();
  assert.equal(newIssue(draft({ filer: own }), ISSUES, tracker, clock).ok, true);
  const made = issues.at(-1)!;
  assert.deepEqual(made.labels, ["kind:task", "area:recipes", "priority:P2", "who:claude", "status:needs-refinement"]);
  assert.equal(made.body, `${TASK_BODY}\nFiled by claude with agent-harness, on its own.\n`);
});

test("filed on its own, --status may be left out: the draft is judged with the triage status", () => {
  const { tracker, issues } = setup();
  const statusless = TASK.filter((l) => !l.startsWith("status:"));
  const r = newIssue(draft({ filer: own, issue: { ...draft().issue, labels: statusless } }), ISSUES, tracker, clock);
  assert.equal(r.ok, true, r.lines.join("\n"));
  assert.ok(issues.at(-1)!.labels.includes("status:needs-refinement"));
  const asked = newIssue(draft({ issue: { ...draft().issue, labels: statusless } }), ISSUES, tracker, clock);
  assert.equal(asked.ok, false, "asked by the owner, the status is still the filer's to give");
  assert.match(asked.lines[0]!, /^the new issue has no status label/);
});

test("asked by the owner, the issue keeps the status given and says so in its last line", () => {
  const { tracker, issues } = setup();
  newIssue(draft(), ISSUES, tracker, clock);
  assert.deepEqual(issues.at(-1)!.labels, TASK);
  assert.match(issues.at(-1)!.body, /\nFiled by claude with agent-harness, asked by the owner\.\n$/);
});

test("an open issue with the same title, compared loosely, gets the new body as a comment, and nothing is created", () => {
  const { tracker, writes } = setup();
  const r = newIssue(draft({ issue: { ...draft().issue, title: "  TASK!" } }), ISSUES, tracker, clock);
  assert.deepEqual(r, {
    ok: true,
    lines: [
      "#2 https://example.test/issues/2 has the same title, so created nothing: its body is a comment there",
      "https://example.test/issues/2#comment",
    ],
  });
  assert.deepEqual(writes, ["comment on #2: Filed by claude with agent-harness, asked by the owner."]);
});

test("at the limit, an issue filed on its own is refused, saying when the window frees up and what to do instead", () => {
  const recent = [filed(10, 11), filed(11, 5), filed(12, 1)];
  const { tracker, writes } = setup([], recent);
  assert.deepEqual(newIssue(draft({ filer: own }), ISSUES, tracker, clock), {
    ok: false,
    lines: [
      "Refused: claude has filed 3 of 3 issues on its own in the last 12 hours.",
      "The window frees up at 2026-12-03T13:00:00.000Z. Until then, list what you",
      "would have filed in a comment on the issue you hold, so nothing is lost.",
    ],
  });
  assert.deepEqual(writes, []);
});

test("the limit counts only this filer's own issues inside the window; one the owner asked for is never refused", () => {
  const others = [
    filed(10, 13),
    filed(11, 2, "Filed by claude with agent-harness, asked by the owner."),
    filed(12, 2, "Filed by owner with agent-harness, on its own."),
    filed(13, 2),
    filed(14, 1),
  ];
  assert.equal(newIssue(draft({ filer: own }), ISSUES, setup([], others).tracker, clock).ok, true);
  const full = [filed(10, 3), filed(11, 2), filed(12, 1)];
  assert.equal(newIssue(draft(), ISSUES, setup([], full).tracker, clock).ok, true);
});

test("--dry-run shows the duplicate it would comment on and the count against the limit, and writes nothing", () => {
  const { tracker, writes } = setup([], [filed(10, 3), filed(11, 2), filed(12, 1)]);
  const r = newIssue(
    draft({ dryRun: true, filer: own, issue: { ...draft().issue, title: "Task" } }),
    ISSUES,
    tracker,
    clock,
  );
  assert.deepEqual(r.lines.slice(2, 6), [
    "Labels: kind:task, area:recipes, priority:P2, who:claude, status:needs-refinement",
    "Parent: #1 (its kind is checked when the issue is created)",
    "Duplicate: #2 https://example.test/issues/2: the new issue's body would be a comment there instead",
    "Limit: claude has filed 3 of 3 issues on its own in the last 12 hours; it would be refused",
  ]);
  assert.deepEqual(writes, []);
});

test("a secret in the draft is refused before anything is read or sent", () => {
  const { tracker, writes } = setup();
  const key = ["sk", "live", "4eC39HqLyjWDarjtT1zdp7dc"].join("_");
  const r = newIssue(
    draft({ dryRun: true, issue: { ...draft().issue, title: `Rotate ${key}` } }),
    ISSUES,
    tracker,
    clock,
  );
  assert.equal(r.ok, false);
  assert.match(
    r.lines[0]!,
    /^the new issue's title holds something shaped like a Stripe key\. .*"Never paste a key\."/,
  );
  assert.deepEqual(writes, []);
});
