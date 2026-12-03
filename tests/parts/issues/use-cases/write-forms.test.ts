/** Tests of `agent-harness issues forms` (spec §3, `forms`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { generatedForms } from "../../../../src/parts/issues/domain/forms.ts";
import { writeForms } from "../../../../src/parts/issues/use-cases/write-forms.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";
import { memoryFiles } from "../../../fixtures/memory-files.ts";

test("writes one form per kind and the config, then only the files that changed", () => {
  const { repo, files } = memoryFiles();
  const first = writeForms(ISSUES, repo);
  assert.equal(first.ok, true);
  assert.deepEqual(
    first.lines,
    generatedForms(ISSUES).map((g) => `wrote ${g.path}`),
  );
  files.set(".github/ISSUE_TEMPLATE/bug.yml", "edited by hand");
  assert.deepEqual(writeForms(ISSUES, repo).lines, [
    "unchanged .github/ISSUE_TEMPLATE/umbrella.yml",
    "unchanged .github/ISSUE_TEMPLATE/task.yml",
    "wrote .github/ISSUE_TEMPLATE/bug.yml",
    "unchanged .github/ISSUE_TEMPLATE/config.yml",
  ]);
});
