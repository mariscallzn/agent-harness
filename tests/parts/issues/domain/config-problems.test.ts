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

test("a status family holds the claim and triage values, a who family exists, and the counts make sense", () => {
  const families = ISSUES.families.filter((f) => f.name !== "status" && f.name !== "who");
  assert.deepEqual(configProblems({ ...ISSUES, families }), [
    'families: there is no "status" family; the claim and triage values are its values',
    'families: there is no "who" family; --filed-by names one of its values',
  ]);
  const odd = {
    ...ISSUES,
    claim: { value: "taken", staleHours: 0 },
    triage: "inbox",
    limits: { issues: 1.5, hours: -1 },
    labelSeparator: "",
  };
  assert.deepEqual(configProblems(odd), [
    'claim.value: "taken" is not a value of the status family',
    'triage: "inbox" is not a value of the status family',
    "claim.staleHours: give the hours after which a claim is stale",
    "limits.issues: give how many issues, 1 or more",
    "limits.hours: give the window's hours",
    'labelSeparator: is empty; use ":" or ": "',
  ]);
});

test("no section or family takes the name of a flag new already has, and every rule has its sentence", () => {
  const clash = { id: "title", label: "Title", about: "t", required: true };
  const area = { id: "area", label: "Area", about: "a", required: false };
  const kinds = [...ISSUES.kinds, { id: "odd", name: "Odd", about: "x", sections: [clash, area] }];
  const families = [...ISSUES.families, { ...ISSUES.families[0]!, name: "parent" }];
  const { secrets: _gone, ...sentences } = ISSUES.sentences;
  assert.deepEqual(configProblems({ ...ISSUES, kinds, families, sentences: sentences as typeof ISSUES.sentences }), [
    'families: "parent" is a flag of `new` already; name the family otherwise',
    'kinds: "odd": section id "title" is a flag of `new` already; name the section otherwise',
    'kinds: "odd": section id "area" is a flag of `new` already; name the section otherwise',
    "sentences.secrets: is missing; quote the sentence of the rules file it breaks",
  ]);
});

test("a section's pattern is a RegExp, its warning days a whole number, and it is a checklist or a date, not both", () => {
  const bad = [
    { id: "a", label: "A", about: "a", required: true, items: { pattern: "^x" as unknown as RegExp } },
    { id: "b", label: "B", about: "b", required: false, items: true as const, date: { warnDays: -1 } },
  ];
  const kinds = [...ISSUES.kinds, { id: "odd", name: "Odd", about: "x", sections: bad }];
  assert.deepEqual(configProblems({ ...ISSUES, kinds, titlePrefix: "x" as unknown as RegExp }), [
    'kinds: "odd": section "a": items.pattern is not a RegExp; write /…/',
    'kinds: "odd": section "b" is both a checklist and a date; make it one',
    'kinds: "odd": section "b": date.warnDays is not a whole number of days, 0 or more',
    "titlePrefix: is not a RegExp; write /…/",
  ]);
});
