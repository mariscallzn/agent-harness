/** Tests of the duplicate match `new` makes before creating (spec §3, `new`, step 4). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { comparable, duplicateOf } from "../../../../src/parts/issues/domain/duplicate.ts";

test("titles are compared lower-cased, every character but a letter or digit a space, spaces collapsed", () => {
  assert.equal(comparable("  Fix: the Login-page!! "), "fix the login page");
  assert.equal(comparable("Añadir la búsqueda (v2)"), "añadir la búsqueda v2");
  assert.equal(comparable("C++ / C#"), "c c");
});

test("the open issue whose title matches is the duplicate; none matching is null", () => {
  const open = [
    { number: 3, title: "Add the search box", url: "u3" },
    { number: 5, title: "Fix the login page", url: "u5" },
  ];
  assert.deepEqual(duplicateOf("fix: THE login page.", open), open[1]);
  assert.equal(duplicateOf("Fix the login pages", open), null);
  assert.equal(duplicateOf("anything", []), null);
  assert.equal(
    duplicateOf("???", [{ number: 8, title: "!!!", url: "u8" }]),
    null,
    "no letters or digits match nothing",
  );
});
