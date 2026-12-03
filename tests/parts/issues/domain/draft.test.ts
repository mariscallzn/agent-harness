/** Tests of what `new` was asked to create (spec §3, `new`, steps 1 and 3). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseArgs } from "node:util";
import { draftFlags, draftFrom, usage } from "../../../../src/parts/issues/domain/draft.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";

const LABELS = ["--area", "recipes", "--area", "search", "--status", "ready", "--priority", "P1", "--who", "claude"];
const TASK = [
  "task",
  "--title",
  " Add it ",
  "--parent",
  "3",
  ...LABELS,
  "--what=x",
  "--done=- [ ] y",
  "--filed-by",
  "claude",
];
const draft = (args: string[]) =>
  draftFrom(parseArgs({ args, options: draftFlags(ISSUES), strict: true, allowPositionals: true }), ISSUES);

test("the arguments become a draft: the kind's label, one label per value, the body rendered from the sections", () => {
  const d = draft(TASK);
  assert.equal(d.parent, 3);
  assert.equal(d.dryRun, false);
  assert.equal(d.issue.title, "Add it");
  assert.equal(d.issue.number, 0);
  assert.deepEqual(d.issue.labels, [
    "kind:task",
    "area:recipes",
    "area:search",
    "status:ready",
    "priority:P1",
    "who:claude",
  ]);
  assert.equal(d.issue.body, "### What\n\nx\n\n### Definition of done\n\n- [ ] y\n\n### Context\n\n_No response_\n");
  assert.equal(draft([...TASK, "--dry-run"]).dryRun, true);
  assert.deepEqual(d.filer, { who: "claude", ownerAsked: false });
  assert.deepEqual(draft([...TASK, "--owner-asked"]).filer, { who: "claude", ownerAsked: true });
});

test("--filed-by is required, and names a value of the who family", () => {
  const without = TASK.slice(0, -2);
  assert.throws(() => draft(without), /^Error: name who files it: --filed-by owner \| claude$/);
  assert.throws(() => draft([...without, "--filed-by", "robot"]), /--filed-by owner \| claude/);
});

test("a section the kind doesn't have, a missing title or a bad parent number is refused", () => {
  assert.throws(() => draft(["epic", "--title", "x"]), /^Error: name one kind: umbrella, task, bug$/);
  assert.throws(() => draft([...TASK, "--goal=g"]), /a task has no --goal/);
  assert.throws(() => draft([...TASK, "--parent", "x"]), /--parent takes an issue number/);
  assert.throws(() => draft(["task", "--what=x"]), /give the issue a --title/);
  assert.throws(() => draft([...TASK, "--colour", "red"]), /Unknown option '--colour'/);
});

test("the usage text is made from the config: the real kinds, their sections and the labels", () => {
  const text = usage(ISSUES);
  assert.match(
    text,
    /^Usage: agent-harness issues new <kind> --title "<title>" \[--parent <number>\] --area <area>… --status/,
  );
  assert.match(text, /\n {2}task: --what\* --done\* --context\n/);
  assert.match(text, /\n {2}area: recipes, search\n/);
  assert.match(text, /Every kind but umbrella needs --parent/);
  assert.match(text, /\n {2}--filed-by <who> \[--owner-asked\] \[--dry-run\]\n/);
  assert.match(
    text,
    /gets the\nneeds-refinement status, so --status may be left out, and counts against the limit of 3 in\n12 hours\./,
  );
});
