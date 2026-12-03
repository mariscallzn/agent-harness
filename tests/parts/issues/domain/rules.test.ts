/** Tests of the rules every issue keeps (spec §2). */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Issue } from "../../../../src/parts/issues/domain/issue.ts";
import { issueFindings } from "../../../../src/parts/issues/domain/rules.ts";
import { ISSUES, TASK, TASK_BODY, UMBRELLA } from "../../../fixtures/issues-config.ts";

const good = (): Issue => ({
  number: 7,
  title: "Add the ingredient list",
  body: TASK_BODY,
  labels: [...TASK, "area:search"],
  parent: { number: 3, labels: UMBRELLA },
});
const whys = (issue: Issue): string[] => issueFindings(issue, ISSUES).map((f) => f.why);

test("an issue that keeps every rule has no findings; neither has an umbrella with no parent", () => {
  assert.deepEqual(whys(good()), []);
  assert.deepEqual(whys({ number: 3, title: "Launch", body: "### Goal\n\ng\n", labels: UMBRELLA, parent: null }), []);
});

test("rule 1, labels: one per one-family, one or more per some-family; a missing label is marked missing", () => {
  const issue = { ...good(), labels: ["kind:task", "status:ready", "status:blocked", "who:claude"] };
  const found = issueFindings(issue, ISSUES);
  assert.deepEqual(
    found.map((f) => [f.why, f.missing]),
    [
      ["#7 has no area label", true],
      ["#7 has 2 status labels", false],
      ["#7 has no priority label", true],
    ],
  );
  assert.equal(found[0]!.fix, "add one or more of: `area:recipes`, `area:search`");
});

test("every finding says what's wrong, quotes the project's rule sentence, and says how to fix it", () => {
  const [f] = issueFindings({ ...good(), title: "Bug: it broke" }, ISSUES);
  assert.deepEqual(f, {
    why: '#7\'s title "Bug: it broke" starts with a prefix',
    source: 'docs/issue-rules.md: "No title prefixes"',
    rule: "title",
    fix: "drop the prefix; the kind is a label",
    missing: false,
  });
});

test("rule 2, no stray labels: a label in no family is wrong unless it is protected (changed)", () => {
  const labels = [...good().labels, "bug", "security", "release: pending", "releases"];
  assert.deepEqual(whys({ ...good(), labels }), [
    "#7 has the label `bug`, which is in no family",
    "#7 has the label `releases`, which is in no family",
  ]);
});

test("rule 3, sections: every required section is filled; _No response_ and the prefilled start count as empty", () => {
  const empty = { ...good(), number: 0, body: "### What\n\n_No response_\n\n### Definition of done\n\n- [ ]\n" };
  assert.deepEqual(whys(empty), [
    'the new issue leaves "What" empty, which kind task requires',
    'the new issue leaves "Definition of done" empty, which kind task requires',
  ]);
  assert.match(issueFindings(empty, ISSUES)[0]!.fix, /^fill its `### What` section: The change to make$/);
});

test("rule 5, parent: every issue but an umbrella has one parent of the parent kind; an umbrella has none", () => {
  assert.deepEqual(
    issueFindings({ ...good(), parent: null }, ISSUES).map((f) => [f.why, f.missing]),
    [["#7 has no parent", true]],
  );
  assert.deepEqual(whys({ ...good(), parent: { number: 4, labels: TASK } }), [
    "#7's parent #4 is of kind task, not umbrella",
  ]);
  assert.deepEqual(whys({ ...good(), labels: UMBRELLA, body: "### Goal\n\ng\n" }), [
    "#7 is of kind umbrella and has a parent",
  ]);
});

test("rule 6, title: no title matches titlePrefix", () => {
  for (const t of ["Bug: it broke", "[task] add it", "feat(search): add it"])
    assert.deepEqual(whys({ ...good(), title: t }), [`#7's title "${t}" starts with a prefix`]);
  for (const t of ["Bake at 180: 20 minutes", "Fix the 3:00 cron"]) assert.deepEqual(whys({ ...good(), title: t }), []);
});

test("a title prefix with the g flag judges every issue alike", () => {
  const config = { ...ISSUES, titlePrefix: /^Bug:/g };
  const prefixed = { ...good(), title: "Bug: x" };
  assert.equal(issueFindings(prefixed, config).length, 1);
  assert.equal(issueFindings(prefixed, config).length, 1);
});

test("every finding names its rule by id", () => {
  const bad = { ...good(), title: "Bug: x", labels: [...TASK, "stray"], parent: null, body: "" };
  assert.deepEqual(
    [...new Set(issueFindings(bad, ISSUES).map((f) => f.rule))],
    ["stray-labels", "sections", "parent", "title"],
  );
});

test("rule 4, section format: a checklist's every line is an item matching its pattern; a date is one real day", () => {
  const ears = {
    id: "criteria",
    label: "Criteria",
    about: "EARS.",
    required: false,
    items: { pattern: /^When\b.*\bshall\b/ },
  };
  const due = { id: "due", label: "Due", about: "When.", required: false, date: { warnDays: 3 } };
  const kinds = ISSUES.kinds.map((k) => (k.id === "task" ? { ...k, sections: [...k.sections, ears, due] } : k));
  const config = { ...ISSUES, kinds };
  const judged = (done: string, criteria: string, day: string) =>
    issueFindings(
      {
        ...good(),
        body: `### What\n\nx\n\n### Definition of done\n\n${done}\n\n### Criteria\n\n${criteria}\n\n### Due\n\n${day}\n`,
      },
      config,
    ).map((f) => `${f.rule}: ${f.why}. Fix: ${f.fix}`);
  assert.deepEqual(judged("- [x] y\n- [ ] z", "- [ ] When it rains, the app shall warn", "2026-12-05"), []);
  assert.deepEqual(judged("- [ ] y\nand z", "- [ ] It warns", "2026-02-30"), [
    `section-format: #7's "Definition of done" has 1 line that isn't a checklist item. Fix: start every line with "- [ ] " or "- [x] "`,
    `section-format: #7's "Criteria" has 1 of 1 items not matching /^When\\b.*\\bshall\\b/. Fix: write each item to match it`,
    `section-format: #7's "Due" doesn't hold one date. Fix: write one date as YYYY-MM-DD`,
  ]);
  assert.deepEqual(
    judged("- [ ] y", "_No response_", "_No response_"),
    [],
    "an empty optional section has no format to keep",
  );
});

test("rule 7, no secrets: a title or body holding something shaped like a key is wrong, and the finding doesn't repeat it", () => {
  const token = ["ghp", "a".repeat(36)].join("_");
  const found = issueFindings(
    { ...good(), title: `Use ${token}`, body: `${TASK_BODY}\n4111 1111 1111 1111\n` },
    ISSUES,
  );
  assert.deepEqual(
    found.map((f) => [f.rule, f.why, f.source]),
    [
      ["secrets", "#7's title holds something shaped like a GitHub token", 'docs/issue-rules.md: "Never paste a key."'],
      ["secrets", "#7's body holds something shaped like a card number", 'docs/issue-rules.md: "Never paste a key."'],
    ],
  );
  assert.ok(found.every((f) => !`${f.why}${f.fix}`.includes(token)));
});
