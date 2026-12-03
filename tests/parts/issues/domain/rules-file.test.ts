/** Tests of the quoted rule sentences (spec §1, `rulesFile` and `sentences`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { sentenceProblems } from "../../../../src/parts/issues/domain/rules-file.ts";
import { ISSUES, RULES_TEXT } from "../../../fixtures/issues-config.ts";

test("every quoted sentence is in the rules file, whatever its line breaks", () => {
  assert.deepEqual(sentenceProblems(ISSUES, RULES_TEXT), []);
  assert.deepEqual(sentenceProblems(ISSUES, RULES_TEXT.replace("one kind, status,", "one kind,\n  status,")), []);
});

test("a check fails when a quoted sentence is no longer in that file, or the file is missing", () => {
  assert.deepEqual(sentenceProblems(ISSUES, RULES_TEXT.replace("No title prefixes", "Titles are plain")), [
    'sentences.title: "No title prefixes" is not in `docs/issue-rules.md`; quote it as written there',
  ]);
  assert.deepEqual(sentenceProblems(ISSUES, null), [
    "rulesFile: `docs/issue-rules.md` is missing; write it, or name the file that states the rules",
  ]);
});

test("a rules file that is a link isn't read: the harness's own tests hold its sentences", () => {
  assert.deepEqual(sentenceProblems({ ...ISSUES, rulesFile: "https://example.test/rules" }, null), []);
});
