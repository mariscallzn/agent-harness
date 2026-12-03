/** Tests of the config checks every command runs first (spec §1, "The config is checked"). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { configProblems } from "../../../../src/parts/issues/domain/config-problems.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";

test("a sound config has no problems", () => assert.deepEqual(configProblems(ISSUES), []));

test("unique ids, a parent kind that exists, and every kind requiring a section; each names its field", () => {
  const task = ISSUES.kinds[1]!;
  const loose = { ...task, id: "loose", sections: task.sections.map((s) => ({ ...s, required: false })) };
  const broken = { ...ISSUES, parentKind: "epic", kinds: [...ISSUES.kinds, task, loose] };
  assert.deepEqual(configProblems(broken), [
    'kinds: "task" is defined twice',
    'kinds: "loose" requires no section; mark one required',
    'parentKind: "epic" is none of the kinds; name one of them',
    'families: "kind" has the value "task" twice',
  ]);
  const badIds = { ...task, id: "Big Task", sections: [{ ...task.sections[0]!, id: "What" }, task.sections[0]!] };
  assert.deepEqual(configProblems({ ...ISSUES, kinds: [ISSUES.kinds[0]!, badIds] }), [
    'kinds: "Big Task" is not lower-case words joined by dashes',
    'kinds: "Big Task": section id "What" is not lower-case-dashed',
    'kinds: "Big Task" has the section label "What" twice',
    'families: "kind": "Big Task" is not words joined by dashes',
  ]);
});

test("label names and colors GitHub accepts, and descriptions of 100 characters or fewer", () => {
  const area = ISSUES.families[0]!;
  const values = [
    { value: "x".repeat(46), about: "a".repeat(101) },
    { value: "two words", about: "" },
  ];
  const families = [{ ...area, color: "0E8A1G", values }, ...ISSUES.families.slice(1)];
  assert.deepEqual(configProblems({ ...ISSUES, families }), [
    'families: "area": color "0E8A1G" is not 6 lower-case hex digits',
    'families: "area": "two words" is not words joined by dashes',
    `families: "area": the label "area:${"x".repeat(46)}" is longer than GitHub's 50 characters`,
    `families: "area": "${"x".repeat(46)}"'s description is over 100 characters; shorten it`,
  ]);
});

test("the forms folder ends with a slash, and no protected label is empty", () => {
  const forms = { ...ISSUES.forms, folder: ".github/forms" };
  assert.deepEqual(configProblems({ ...ISSUES, forms, protectedLabels: ["ok", " *"] }), [
    'forms.folder: end it with "/", as in ".github/ISSUE_TEMPLATE/"',
    "protectedLabels: an entry is empty; name the label, or its start followed by *",
  ]);
});
