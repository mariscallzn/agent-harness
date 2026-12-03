/** Tests of how a finding names an issue. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { named } from "../../../../src/parts/issues/domain/issue.ts";

test("an issue is named by its number; a draft not yet created is the new issue", () => {
  assert.equal(named({ number: 7, title: "", body: "", labels: [], parent: null }), "#7");
  assert.equal(named({ number: 0, title: "", body: "", labels: [], parent: null }), "the new issue");
});
