/** Tests of the filer line `new` adds to an issue it files (spec §3, `new`, step 3). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { filerLine, filerOf, marked, withoutFiler } from "../../../../src/parts/issues/domain/filer.ts";
import { ISSUES, TASK, TASK_BODY } from "../../../fixtures/issues-config.ts";

const own = { who: "claude", ownerAsked: false };
const asked = { who: "owner", ownerAsked: true };

test("the line says who filed it, on its own or asked by the owner, and reads back from the body's last line", () => {
  assert.equal(filerLine(own), "Filed by claude with agent-harness, on its own.");
  assert.equal(filerLine(asked), "Filed by owner with agent-harness, asked by the owner.");
  assert.deepEqual(filerOf(`${TASK_BODY}\n${filerLine(own)}\n\n`), own);
  assert.deepEqual(filerOf(`x\r\n${filerLine(asked)}\r\n`), asked);
  assert.equal(filerOf(`${filerLine(own)}\nmore`), null, "only the last line counts");
  assert.equal(filerOf(TASK_BODY), null);
});

test("the body without its filer line is the body as written", () => {
  assert.equal(withoutFiler(`a\n\n${filerLine(own)}\n`), "a\n");
  assert.equal(withoutFiler("a\n"), "a\n");
});

test("marked: the filer line goes last; filed on its own, the triage status replaces the one given", () => {
  const issue = { number: 0, title: "t", body: TASK_BODY, labels: TASK, parent: null };
  const mine = marked(issue, own, ISSUES);
  assert.equal(mine.body, `${TASK_BODY}\n${filerLine(own)}\n`);
  assert.deepEqual(mine.labels, ["kind:task", "area:recipes", "priority:P2", "who:claude", "status:needs-refinement"]);
  assert.deepEqual(marked(issue, asked, ISSUES).labels, TASK);
  const spaced = { ...ISSUES, labelSeparator: ": " };
  const labels = marked({ ...issue, labels: ["status: ready", "who: claude"] }, own, spaced).labels;
  assert.deepEqual(labels, ["who: claude", "status: needs-refinement"]);
});
