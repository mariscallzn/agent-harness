/** Tests of the body format GitHub's issue forms write (spec §2, "The body format"). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { filled, parseBody, renderBody } from "../../../../src/parts/issues/domain/body.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";

const task = ISSUES.kinds[1]!;

test("a body is one ### section per box in the kind's order, _No response_ for an empty one", () => {
  const body = renderBody(task.sections, { what: "Do it.", done: "- [x] done" });
  assert.equal(body, "### What\n\nDo it.\n\n### Definition of done\n\n- [x] done\n\n### Context\n\n_No response_\n");
});

test("a body reads back as written; text before the first heading is ignored; _No response_ reads as empty", () => {
  const read = parseBody("Intro dropped\n### What\r\n\r\nDo it.\n\n### Context\n\n_No response_\n");
  assert.deepEqual(
    [...read],
    [
      ["What", "Do it."],
      ["Context", ""],
    ],
  );
  const body = renderBody(task.sections, { what: "a", done: "- [ ] b" });
  assert.equal(parseBody(body).get("Definition of done"), "- [ ] b");
});

test("a section is filled unless it is empty or only its prefilled start", () => {
  const done = task.sections[1]!;
  assert.equal(filled("- [ ] ship it", done), true);
  assert.equal(filled("- [ ]", done), false);
  assert.equal(filled("", done), false);
  assert.equal(filled(undefined, done), false);
});

test("a filer line at the end of the body is not part of its last section", () => {
  const body = `${renderBody(task.sections, { what: "x" })}\nFiled by claude with agent-harness, on its own.\n`;
  assert.equal(parseBody(body).get("Context"), "");
  assert.equal(parseBody(body.replace("on its own", "on its way")).get("Context")?.endsWith("on its way."), true);
});
