/** Tests of the finding format (spec §2): what's wrong, the rule sentence it quotes, and the fix. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { findingLine, isLink, quoted, RULE_IDS, rulesNamed } from "../../../../src/parts/issues/domain/finding.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";

test("a finding quotes the project's rule sentence from its rules file, and reads as one line", () => {
  assert.equal(quoted(ISSUES, "title"), 'docs/issue-rules.md: "No title prefixes"');
  assert.equal(
    findingLine({ why: "it's wrong", source: 'f: "s"', fix: "fix it" }),
    'it\'s wrong. f: "s". Fix: fix it.',
  );
});

test("the rule ids, in the order the rules run; a rules file may be a link, which Markdown names as one", () => {
  assert.deepEqual(RULE_IDS, ["labels", "stray-labels", "sections", "section-format", "parent", "title", "secrets"]);
  assert.equal(isLink("https://example.test/rules"), true);
  assert.equal(isLink("docs/issue-rules.md"), false);
  assert.equal(rulesNamed(ISSUES), "`docs/issue-rules.md`");
  assert.equal(
    rulesNamed({ ...ISSUES, rulesFile: "https://example.test/r" }),
    "[the issue rules](https://example.test/r)",
  );
});
