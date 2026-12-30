/** Tests of `agent-harness issues check --live` (spec §3, `check --live`): comments, known debt, claims, due dates. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { allLabels } from "../../../../src/parts/issues/domain/labels.ts";
import { MARKER } from "../../../../src/parts/issues/domain/live-note.ts";
import { checkLive } from "../../../../src/parts/issues/use-cases/check-live.ts";
import type { IssuesConfig } from "../../../../src/parts/issues/domain/config.ts";
import type { IssueTracker } from "../../../../src/parts/issues/ports/issue-tracker.ts";
import type { RepoFiles } from "../../../../src/parts/issues/ports/repo-files.ts";
import { GOAL_BODY, ISSUES, TASK, TASK_BODY, UMBRELLA } from "../../../fixtures/issues-config.ts";
import { fakeTracker, labelsOf, type FakeIssue } from "../../../fixtures/fake-tracker.ts";
import { memoryFiles } from "../../../fixtures/memory-files.ts";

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
const NOW = new Date("2026-12-03T12:00:00Z");
const DEBT = ".github/issues-known-debt.json";
const RUN = { only: null, event: false, recordDebt: false, dryRun: false };
/** A live run by hand: every open issue, or only issue `only`, with these project files and config. */
const live = (tracker: IssueTracker, only: number | null, files: RepoFiles = memoryFiles().repo, config = ISSUES) =>
  checkLive(tracker, files, { now: () => NOW }, config, { ...RUN, only });
/** The same on an issue event, as the reusable workflow runs it. */
const onEvent = (tracker: IssueTracker, only: number) =>
  checkLive(tracker, memoryFiles().repo, { now: () => NOW }, ISSUES, { ...RUN, only, event: true });

test("comments once on a broken issue, keeps the comment current, says when it's fixed, and fails while broken", () => {
  const { tracker, writes, issues } = fakeTracker([umbrella(), task(2, { title: "Bug: it broke" }), task(3)], LABELS);
  const first = live(tracker, null);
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
  live(tracker, null);
  assert.equal(writes.length, 1, "the same findings write nothing");
  issues[1]!.title = "It broke";
  assert.deepEqual(live(tracker, null), { ok: true, lines: ["every rule holds"] });
  assert.deepEqual(writes, ["add note on #2", "edit note on #2"]);
  assert.match(issues[1]!.note!.body, /keeps every rule .* now/);
});

test("an issue event judges that issue alone, and leaves one that only lacks a label or parent to the daily run", () => {
  const { tracker, writes, issues } = fakeTracker(
    [umbrella(), task(2, { parent: null, labels: TASK.slice(0, 4) }), task(3, { title: "Bug: x" })],
    LABELS,
  );
  assert.deepEqual(onEvent(tracker, 2), { ok: true, lines: ["every rule holds"] });
  assert.deepEqual(writes, []);
  const daily = live(tracker, null);
  assert.equal(daily.lines.at(-1), "2 issues with rule breaks");
  assert.match(issues[1]!.note!.body, /no who label[\s\S]*no parent/);
  assert.equal(onEvent(tracker, 2).ok, false, "once commented, an event keeps the comment whole");
});

test("one issue checked by hand reports what it lacks and fails, with no comment from the check yet", () => {
  const { tracker, writes } = fakeTracker([umbrella(), task(2, { parent: null, labels: TASK.slice(0, 4) })], LABELS);
  const r = live(tracker, 2);
  assert.equal(r.ok, false);
  assert.match(r.lines.join("\n"), /no who label[\s\S]*no parent[\s\S]*1 issue with rule breaks/);
  assert.deepEqual(writes, ["add note on #2"]);
});

test("a dry run finds and fails the same, writes nothing, and counts the comments a real run would write", () => {
  const issues = () => [
    umbrella(),
    task(2, { title: "Bug: x" }),
    task(3, { note: { id: "n", body: `${MARKER}\nold` } }),
  ];
  const dry = (only: number | null, from = issues()) => {
    const { tracker, writes } = fakeTracker(from, LABELS);
    const r = checkLive(tracker, memoryFiles().repo, { now: () => NOW }, ISSUES, { ...RUN, only, dryRun: true });
    assert.deepEqual(writes, []);
    return r;
  };
  const line = (n: string): string => `Dry run: nothing written; a real run would add or edit ${n}`;
  const { tracker, writes } = fakeTracker(issues(), LABELS);
  const real = live(tracker, null);
  assert.equal(writes.length, 2);
  assert.deepEqual(dry(null), {
    ok: real.ok,
    lines: [...real.lines.slice(0, -1), line("2 comments"), real.lines.at(-1)],
  });
  assert.deepEqual(dry(2).lines.slice(-2), [line("1 comment"), "1 issue with rule breaks"]);
  assert.deepEqual(dry(1), { ok: true, lines: [line("0 comments"), "every rule holds"] });
});

test("a run on an issue that is closed or doesn't exist says so and fails", () => {
  const { tracker, writes } = fakeTracker([umbrella(), task(2, { title: "Bug: x", open: false })], LABELS);
  for (const n of [2, 9]) {
    assert.deepEqual(live(tracker, n), {
      ok: false,
      lines: [`#${n} is closed or doesn't exist: not judged. Fix: name an open issue.`],
    });
  }
  assert.deepEqual(writes, []);
});

test("a one-issue run makes the same tracker calls whatever the number of open issues", () => {
  const callsWith = (count: number): string[] => {
    const calls: string[] = [];
    const { tracker } = fakeTracker([umbrella(), ...Array.from({ length: count }, (_, i) => task(i + 2))], LABELS);
    const counting = new Proxy(tracker, {
      get: (target, name: keyof IssueTracker) => (calls.push(name), target[name]),
    });
    assert.equal(live(counting, 2).ok, true);
    return calls;
  };
  assert.deepEqual(callsWith(1), ["openIssue"]);
  assert.deepEqual(callsWith(300), ["openIssue"]);
});

test("closed issues are never judged", () => {
  const { tracker, writes } = fakeTracker([umbrella(), task(2, { title: "Bug: x", open: false })], LABELS);
  assert.equal(live(tracker, null).ok, true);
  assert.deepEqual(writes, []);
});

test("the daily run reports the changes the label sync would make; an issue event doesn't look", () => {
  const extra = [
    ...LABELS,
    { name: "bug", color: "d73a4a", description: "" },
    { name: "security", color: "ee0701", description: "" },
  ];
  const { tracker } = fakeTracker([umbrella()], extra);
  assert.deepEqual(live(tracker, null).lines, [
    "GitHub's labels differ from the config; `agent-harness issues labels-sync` (with the owner's go) would:",
    "  delete bug",
    "every rule holds",
  ]);
  assert.deepEqual(live(tracker, 1).lines, ["every rule holds"]);
});

test("what the run prints goes to CI's log, so a secret in a title is blanked there too", () => {
  const token = ["ghp", "g".repeat(36)].join("_");
  const { tracker } = fakeTracker([umbrella(), task(2, { title: `Bug: ${token}` })], LABELS);
  const r = live(tracker, null);
  assert.ok(r.lines.every((l) => !l.includes(token)));
  assert.equal(r.lines[0], "#2 Bug: [secret]");
});

test("a finding listed as known debt is reported, not failed, and still gets its comment", () => {
  const { tracker, writes } = fakeTracker([umbrella(), task(2, { title: "Bug: x" })], LABELS);
  const files = memoryFiles({ [DEBT]: '[{ "issue": 2, "rule": "title" }]' }).repo;
  const r = live(tracker, null, files);
  assert.equal(r.ok, true);
  assert.equal(
    r.lines[1],
    '  #2\'s title "Bug: x" starts with a prefix. Fix: drop the prefix; the kind is a label. (known debt)',
  );
  assert.equal(r.lines.at(-1), "every rule holds");
  assert.deepEqual(writes, ["add note on #2"]);
});

test("a listed finding that no longer occurs fails the run, so the list only shrinks", () => {
  const { tracker } = fakeTracker([umbrella(), task(2)], LABELS);
  const files = memoryFiles({ [DEBT]: '[{ "issue": 2, "rule": "title" }, { "issue": 7, "rule": "parent" }]' }).repo;
  assert.deepEqual(live(tracker, null, files), {
    ok: false,
    lines: [
      `${DEBT}: issue #2, rule title: no longer occurs. Fix: remove this entry.`,
      `${DEBT}: issue #7, rule parent: no longer occurs. Fix: remove this entry.`,
      "every rule holds",
    ],
  });
  assert.equal(
    live(tracker, 2, files).lines[0],
    `${DEBT}: issue #2, rule title: no longer occurs. Fix: remove this entry.`,
  );
  assert.equal(live(tracker, 2, files).lines.length, 2, "an event judges only its own issue's entries");
});

test("the known-debt file is read from the config's path, and one that isn't a list of entries stops the run", () => {
  const { tracker } = fakeTracker([umbrella(), task(2, { title: "Bug: x" })], LABELS);
  const files = memoryFiles({ "debt.json": '[{ "issue": 2, "rule": "title" }]', [DEBT]: "{" }).repo;
  assert.equal(live(tracker, null, files, { ...ISSUES, knownDebt: "debt.json" }).ok, true);
  assert.throws(() => live(tracker, null, files), /issues-known-debt\.json is not JSON/);
});

test("--record-debt writes today's findings, sorted, only when the file doesn't exist yet", () => {
  const { tracker } = fakeTracker(
    [umbrella(), task(3, { title: "Bug: x", parent: null }), task(2, { labels: TASK.slice(0, 4) })],
    LABELS,
  );
  const { repo, files } = memoryFiles();
  const record = () => checkLive(tracker, repo, { now: () => NOW }, ISSUES, { ...RUN, recordDebt: true });
  const r = record();
  assert.equal(r.ok, true);
  assert.equal(r.lines[0], `recorded 3 findings as known debt in ${DEBT}; commit it with the owner's go`);
  assert.equal(
    files.get(DEBT),
    '[\n  { "issue": 2, "rule": "labels" },\n  { "issue": 3, "rule": "parent" },\n  { "issue": 3, "rule": "title" }\n]\n',
  );
  assert.deepEqual(record(), {
    ok: false,
    lines: [`${DEBT} exists already; it only shrinks, so edit it rather than record it again`],
  });
});

test("the daily run reports a claim with no activity for longer than the claim's hours", () => {
  const claimed = [...TASK.filter((l) => !l.startsWith("status:")), "status:in-progress"];
  const at = (hours: number): Date => new Date(NOW.getTime() - hours * 3600_000);
  const labeled = (hours: number) => [{ label: "status:in-progress", at: at(hours) }];
  const { tracker } = fakeTracker(
    [
      umbrella(),
      task(2, { labels: claimed, activity: { labeled: labeled(30), comments: [] } }),
      task(3, { labels: claimed, activity: { labeled: labeled(30), comments: [{ body: "still on it", at: at(2) }] } }),
      task(4, { labels: claimed, activity: { labeled: labeled(30), comments: [{ body: `${MARKER}\nx`, at: at(1) }] } }),
      task(5, { labels: claimed }),
      task(6, { activity: { labeled: labeled(30), comments: [] } }),
    ],
    LABELS,
  );
  assert.deepEqual(live(tracker, null).lines, [
    "Likely abandoned claims:",
    "  #2 Task 2: claimed (`status:in-progress`) with no activity for 30 hours; likely abandoned",
    "  #4 Task 4: claimed (`status:in-progress`) with no activity for 30 hours; likely abandoned",
    "  #5 Task 5: claimed (`status:in-progress`) with no activity on record; likely abandoned",
    "every rule holds",
  ]);
  assert.deepEqual(live(tracker, 2).lines, ["every rule holds"], "an issue event doesn't look");
});

test("the daily run reports a date section due within its warning days, or past", () => {
  const due = { id: "due", label: "Due", about: "When.", required: false, date: { warnDays: 3 } };
  const kinds = ISSUES.kinds.map((k) => (k.id === "task" ? { ...k, sections: [...k.sections, due] } : k));
  const config: IssuesConfig = { ...ISSUES, kinds };
  const body = (day: string): string => `${TASK_BODY}\n### Due\n\n${day}\n`;
  const { tracker } = fakeTracker(
    [
      umbrella(),
      task(2, { body: body("2026-12-05") }),
      task(3, { body: body("2026-12-20") }),
      task(4, { body: body("2026-11-30") }),
    ],
    LABELS,
  );
  assert.deepEqual(live(tracker, null, memoryFiles().repo, config).lines, [
    "Due dates:",
    '  #2 Task 2: "Due" is 2026-12-05, in 2 days',
    '  #4 Task 4: "Due" is 2026-11-30, 3 days ago',
    "every rule holds",
  ]);
});
