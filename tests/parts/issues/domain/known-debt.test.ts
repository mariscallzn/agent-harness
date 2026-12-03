/** Tests of the known-debt file (spec §3, `check --live`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_KNOWN_DEBT,
  debtPath,
  debtText,
  parseDebt,
  staleDebt,
} from "../../../../src/parts/issues/domain/known-debt.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";

test("the file's path is the config's, or .github/issues-known-debt.json", () => {
  assert.equal(DEFAULT_KNOWN_DEBT, ".github/issues-known-debt.json");
  assert.equal(debtPath(ISSUES), DEFAULT_KNOWN_DEBT);
  assert.equal(debtPath({ ...ISSUES, knownDebt: "debt.json" }), "debt.json");
});

test("the file is a JSON array of issue and rule; a missing file is no debt; anything else is refused", () => {
  assert.deepEqual(parseDebt('[{ "issue": 2, "rule": "title", "note": "x" }]', "d.json"), [
    { issue: 2, rule: "title" },
  ]);
  assert.deepEqual(parseDebt(null, "d.json"), []);
  assert.throws(() => parseDebt("[", "d.json"), /^Error: d\.json is not JSON; it holds an array of/);
  assert.throws(
    () => parseDebt('[{ "issue": 2, "rule": "spelling" }]', "d.json"),
    /must be an array of .*rule ids: labels, stray-labels/,
  );
  assert.throws(() => parseDebt('{ "issue": 2, "rule": "title" }', "d.json"), /must be an array/);
});

test("the file's text holds each entry once, sorted by issue then rule, one per line", () => {
  const text = debtText([
    { issue: 9, rule: "title" },
    { issue: 2, rule: "sections" },
    { issue: 9, rule: "labels" },
    { issue: 2, rule: "sections" },
  ]);
  assert.equal(
    text,
    '[\n  { "issue": 2, "rule": "sections" },\n  { "issue": 9, "rule": "labels" },\n  { "issue": 9, "rule": "title" }\n]\n',
  );
  assert.deepEqual(parseDebt(text, "d.json").length, 3);
  assert.equal(debtText([]), "[]\n");
});

test("an entry no longer found is stale, among the judged issues only", () => {
  const debt = [
    { issue: 2, rule: "title" as const },
    { issue: 3, rule: "parent" as const },
  ];
  const found = [{ issue: 2, rule: "title" as const }];
  assert.deepEqual(staleDebt(debt, found, null), [{ issue: 3, rule: "parent" }]);
  assert.deepEqual(staleDebt(debt, found, [2]), []);
  assert.deepEqual(staleDebt(debt, [], [2]), [{ issue: 2, rule: "title" }]);
});
