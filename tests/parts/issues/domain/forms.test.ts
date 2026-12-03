/** Tests of the generated issue forms (spec §3, `forms`, and `check`'s forms part). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { parse } from "yaml";
import { formFindings, generatedForms } from "../../../../src/parts/issues/domain/forms.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";

const FORMS = generatedForms(ISSUES);
const folder = ISSUES.forms.folder;
const committed = (changes: Record<string, string | null> = {}) => {
  const files = new Map<string, string | null>(FORMS.map((g) => [g.path, g.text]));
  for (const [p, t] of Object.entries(changes)) files.set(p, t);
  return {
    present: [...files].filter(([, t]) => t !== null).map(([p]) => p),
    read: (rel: string) => files.get(rel) ?? null,
  };
};

test("one form per kind, then a config turning blank issues off, each opening with the header", () => {
  assert.deepEqual(
    FORMS.map((g) => g.path),
    [...ISSUES.kinds.map((k) => `${folder}${k.id}.yml`), `${folder}config.yml`],
  );
  for (const g of FORMS) assert.ok(g.text.startsWith(`${ISSUES.forms.header}\n`), g.path);
  assert.deepEqual(parse(FORMS.at(-1)!.text), { blank_issues_enabled: false });
});

test("each box is a text area, the kind's label applied, required boxes marked, the start prefilled", () => {
  const task = parse(FORMS.find((g) => g.path.endsWith("/task.yml"))!.text);
  assert.equal(task.name, "Task");
  assert.equal(task.description, "One piece of work that ends in a change.");
  assert.deepEqual(task.labels, ["kind:task"]);
  assert.deepEqual(task.body[1], {
    type: "textarea",
    id: "done",
    attributes: { label: "Definition of done", description: "A checklist.", value: "- [ ] " },
    validations: { required: true },
  });
  assert.deepEqual(task.body[2].validations, { required: false });
});

test("the check finds a form that is missing, edited by hand, or not made from the config", () => {
  const ok = committed();
  assert.deepEqual(formFindings(ISSUES, ok.present, ok.read), []);
  const bad = committed({
    [`${folder}bug.yml`]: null,
    [`${folder}task.yml`]: `${FORMS[1]!.text}# my edit\n`,
    [`${folder}feature.yml`]: "name: Feature\n",
  });
  const found = formFindings(ISSUES, bad.present, bad.read);
  assert.deepEqual(
    found.map((f) => f.why),
    [
      "`.github/ISSUE_TEMPLATE/task.yml` differs from what the config generates",
      "`.github/ISSUE_TEMPLATE/bug.yml` is missing",
      "`.github/ISSUE_TEMPLATE/feature.yml` is not generated from the config",
    ],
  );
  assert.match(found[0]!.fix, /agent-harness issues forms/);
  assert.equal(found[0]!.source, 'docs/issue-rules.md: "The issue forms are generated from the config and committed."');
});
