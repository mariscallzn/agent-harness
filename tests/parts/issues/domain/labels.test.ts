/** Tests of the labels a config defines (spec §1: kinds, kindFamily, families, protectedLabels). */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allFamilies,
  allLabels,
  family,
  isProtected,
  kindOf,
  labelName,
  STATUS,
  WHO,
} from "../../../../src/parts/issues/domain/labels.ts";
import { ISSUES, TASK, UMBRELLA } from "../../../fixtures/issues-config.ts";

test("the kind family comes first, one value per kind, then the families; each label is family:value", () => {
  assert.deepEqual(
    allFamilies(ISSUES).map((f) => [f.name, f.count, f.values.length]),
    [
      ["kind", "one", 3],
      ["area", "some", 2],
      ["status", "one", 4],
      ["priority", "one", 2],
      ["who", "one", 2],
    ],
  );
  assert.equal(labelName(ISSUES, "status", "ready"), "status:ready");
  assert.equal(labelName({ ...ISSUES, labelSeparator: ": " }, "status", "ready"), "status: ready");
  assert.deepEqual(allLabels(ISSUES)[0], {
    name: "kind:umbrella",
    color: "5319e7",
    about: "Groups the issues of one outcome.",
  });
  assert.equal(allLabels(ISSUES).length, 13);
  assert.deepEqual(allLabels({ ...ISSUES, labelSeparator: ": " }).at(-1)?.name, "who: claude");
});

test("an issue's kind is the one kind label it carries; none or two name no kind", () => {
  assert.equal(kindOf(TASK, ISSUES)?.id, "task");
  assert.equal(kindOf(["area:recipes"], ISSUES), null);
  assert.equal(kindOf([...TASK, ...UMBRELLA], ISSUES), null);
});

test("a protected label is named exactly, or starts with what comes before a name's ending *", () => {
  assert.equal(isProtected("security", ISSUES), true);
  assert.equal(isProtected("release: tagged", ISSUES), true);
  assert.equal(isProtected("security-review", ISSUES), false);
  assert.equal(isProtected("release:tagged", ISSUES), false);
  assert.equal(isProtected("security", { ...ISSUES, protectedLabels: undefined }), false);
});

test("the status and who families are found by name; a family the config lacks is undefined", () => {
  assert.deepEqual(
    family(ISSUES, STATUS)?.values.map((v) => v.value),
    ["needs-refinement", "ready", "in-progress", "blocked"],
  );
  assert.equal(family(ISSUES, WHO)?.name, "who");
  assert.equal(family(ISSUES, "kind")?.values.length, 3);
  assert.equal(family(ISSUES, "size"), undefined);
});
