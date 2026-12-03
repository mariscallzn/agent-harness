/** Tests of `agent-harness issues check`, offline (spec §3, `check`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { generatedForms } from "../../../../src/parts/issues/domain/forms.ts";
import { housePreset } from "../../../../src/parts/issues/domain/house-preset.ts";
import { check } from "../../../../src/parts/issues/use-cases/check.ts";
import { ISSUES, RULES_FILE, RULES_TEXT } from "../../../fixtures/issues-config.ts";
import { memoryFiles } from "../../../fixtures/memory-files.ts";

const sound = () => ({
  [RULES_FILE]: RULES_TEXT,
  ...Object.fromEntries(generatedForms(ISSUES).map((g) => [g.path, g.text])),
});

test("passes when every form is what the config generates and every quoted sentence is written", () => {
  assert.deepEqual(check(ISSUES, memoryFiles(sound()).repo), {
    ok: true,
    lines: ["the config is sound, its rule sentences are written, and 4 forms match it"],
  });
});

test("fails on a missing or changed form, an extra file, or a sentence no longer in the rules file", () => {
  const files = {
    ...sound(),
    [RULES_FILE]: RULES_TEXT.replace("No title prefixes", "Plain titles"),
    ".github/ISSUE_TEMPLATE/bug.yml": "edited",
    ".github/ISSUE_TEMPLATE/extra.yml": "name: Extra\n",
  };
  const r = check(ISSUES, memoryFiles(files).repo);
  assert.equal(r.ok, false);
  assert.equal(r.lines.length, 3);
  assert.match(r.lines[0]!, /^sentences\.title: "No title prefixes" is not in/);
  assert.match(
    r.lines[1]!,
    /bug\.yml` differs from what the config generates\. docs\/issue-rules\.md: ".*"\. Fix: run/,
  );
  assert.match(r.lines[2]!, /extra\.yml` is not generated from the config/);
});

test("a config of the house preset and its areas passes once its forms are written; its linked rules aren't read", () => {
  const preset = housePreset({ areas: [{ value: "app", about: "The app" }] }, "0.2.0");
  const forms = Object.fromEntries(generatedForms(preset).map((g) => [g.path, g.text]));
  assert.deepEqual(check(preset, memoryFiles(forms).repo), {
    ok: true,
    lines: ["the config is sound, its rules are linked, and 8 forms match it"],
  });
});
