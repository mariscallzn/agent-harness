/** Tests of the daily run's warning about due dates (spec §3, `check --live`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { IssuesConfig } from "../../../../src/parts/issues/domain/config.ts";
import { dueLines } from "../../../../src/parts/issues/domain/due-dates.ts";
import { ISSUES, TASK, TASK_BODY } from "../../../fixtures/issues-config.ts";

const due = { id: "due", label: "Due", about: "When.", required: false, date: { warnDays: 2 } };
const config: IssuesConfig = {
  ...ISSUES,
  kinds: ISSUES.kinds.map((k) => (k.id === "task" ? { ...k, sections: [...k.sections, due] } : k)),
};
const task = (number: number, day: string) => ({
  number,
  title: `T${number}`,
  body: `${TASK_BODY}\n### Due\n\n${day}\n`,
  labels: TASK,
  parent: null,
});
const NOW = new Date("2026-12-03T23:30:00Z");

test("a date within its warning days, today or past is reported, counted in whole days from today in UTC", () => {
  const issues = [
    task(1, "2026-12-05"),
    task(2, "2026-12-06"),
    task(3, "2026-12-03"),
    task(4, "2026-12-02"),
    task(5, "2026-12-04"),
    task(6, "soon"),
    task(7, "_No response_"),
  ];
  assert.deepEqual(dueLines(issues, config, NOW), [
    '#1 T1: "Due" is 2026-12-05, in 2 days',
    '#3 T3: "Due" is 2026-12-03, today',
    '#4 T4: "Due" is 2026-12-02, 1 day ago',
    '#5 T5: "Due" is 2026-12-04, in 1 day',
  ]);
});

test("a kind with no date section, or an issue of no kind, has nothing due", () => {
  assert.deepEqual(dueLines([task(1, "2026-12-03")], ISSUES, NOW), []);
  assert.deepEqual(dueLines([{ ...task(1, "2026-12-03"), labels: [] }], config, NOW), []);
});
