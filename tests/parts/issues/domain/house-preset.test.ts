/**
 * Tests of the house preset (spec §6): it is section 6 as data. Section 6 is read from the spec itself, so its
 * sentences, kinds, sections and families can't drift from what the preset holds, and a project's config made of the
 * preset and its areas is sound.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { configProblems } from "../../../../src/parts/issues/domain/config-problems.ts";
import { EARS, housePreset, presetRules } from "../../../../src/parts/issues/domain/house-preset.ts";
import { allLabels } from "../../../../src/parts/issues/domain/labels.ts";
import { sentenceProblems } from "../../../../src/parts/issues/domain/rules-file.ts";

const SPEC = fs.readFileSync(path.resolve(import.meta.dirname, "../../../../docs/parts/issues.md"), "utf8");
const HEADING = "## 6. The house preset";
const SECTION_6 = SPEC.slice(SPEC.indexOf(HEADING));
const AREAS = [{ value: "app", about: "The app" }];
const preset = housePreset({ areas: AREAS }, "9.8.7");

/** The rows of the Markdown table whose header row starts with `| <first> |`, each a list of trimmed cells. */
function table(first: string): string[][] {
  const lines = SECTION_6.split("\n");
  const start = lines.findIndex((l) => l.startsWith(`| ${first} |`));
  const rows = lines.slice(start + 2);
  const end = rows.findIndex((l) => !l.startsWith("|"));
  return rows.slice(0, end).map((r) =>
    r
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim()),
  );
}
const code = (cell: string): string => cell.replace(/`/g, "");

test("every rule sentence the preset quotes is in section 6, which its link names at the harness's tag", () => {
  assert.deepEqual(sentenceProblems({ ...preset, rulesFile: "docs/parts/issues.md" }, SECTION_6), []);
  assert.equal(preset.rulesFile, presetRules("9.8.7"));
  assert.equal(
    preset.rulesFile,
    "https://github.com/mariscallzn/agent-harness/blob/v9.8.7/docs/parts/issues.md#6-the-house-preset",
  );
  const anchor = HEADING.slice(3)
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/ /g, "-");
  assert.equal(preset.rulesFile.split("#")[1], anchor);
});

test("the kinds are section 6's: id, form name, what it is, and sections in order, * marking the required", () => {
  const rows = table("Kind").map(([id, name, about, sections]) => [
    code(id!),
    name,
    about,
    sections!.replace(/\\\*/g, "*"),
  ]);
  const kinds = preset.kinds.map((k) => [
    k.id,
    k.name,
    k.about,
    k.sections.map((s) => `${s.label}${s.required ? "*" : ""}`).join(", "),
  ]);
  assert.deepEqual(kinds, rows);
  assert.equal(preset.parentKind, "umbrella");
});

test("each section's id is its label in lower case with dashes, and its description is section 6's", () => {
  const about = new Map(table("Section").map(([label, text]) => [label!, text!]));
  for (const s of preset.kinds.flatMap((k) => k.sections)) {
    assert.equal(s.id, s.label.toLowerCase().replace(/ /g, "-"));
    assert.equal(s.about, about.get(s.label), s.label);
  }
});

test("Acceptance criteria and Definition of done are checklists starting with - [ ]; criteria items are EARS", () => {
  const sections = preset.kinds.flatMap((k) => k.sections);
  for (const s of sections.filter((x) => x.label === "Acceptance criteria")) {
    assert.deepEqual({ start: s.start, items: s.items }, { start: "- [ ] ", items: { pattern: EARS } });
  }
  for (const s of sections.filter((x) => x.label === "Definition of done")) {
    assert.deepEqual({ start: s.start, items: s.items }, { start: "- [ ] ", items: true });
  }
  assert.equal(
    sections.filter((s) => s.items).length,
    7,
    "three code kinds with criteria, four others with a definition of done",
  );
  assert.equal(String(EARS), "/^(The|When|While|If|Where)\\b.*\\bshall\\b/");
  assert.ok(EARS.test("When the owner asks, the tool shall file it"));
  assert.ok(!EARS.test("It files it"));
});

test("the families are section 6's: description, count, color and values with their text; areas are the project's", () => {
  const rows = table("Family");
  const families = [{ ...preset.kindFamily, count: "one" }, ...preset.families];
  assert.deepEqual(
    families.map((f) => [f.name, f.about, f.count, f.color]),
    rows.map(([name, about, count, color]) => [code(name!), about, count === "one" ? "one" : "some", code(color!)]),
  );
  const status = preset.families.find((f) => f.name === "status")!;
  assert.deepEqual(status.values.map((v) => `\`${v.value}\` ${v.about}`).join(" · "), rows[2]![4]);
  const priority = preset.families.find((f) => f.name === "priority")!;
  assert.deepEqual(priority.values.map((v) => `\`${v.value}\` ${v.about}`).join(" · "), rows[1]![4]);
  const who = preset.families.find((f) => f.name === "who")!;
  assert.deepEqual(who.values.map((v) => `\`${v.value}\` (${v.about})`).join(" · "), rows[3]![4]);
  assert.deepEqual(preset.families.at(-1)!.values, AREAS);
});

test("labels read `type: bug`; claims, triage and limits are section 6's; forms open with the preset's header", () => {
  assert.ok(
    allLabels(preset).some(
      (l) => l.name === "type: bug" && l.about === "Something that worked, or should, and doesn't",
    ),
  );
  assert.deepEqual(
    { claim: preset.claim, triage: preset.triage, limits: preset.limits },
    { claim: { value: "in-progress", staleHours: 24 }, triage: "needs-refinement", limits: { issues: 10, hours: 12 } },
  );
  assert.deepEqual(preset.forms, {
    folder: ".github/ISSUE_TEMPLATE/",
    header: "# Generated by agent-harness from the house preset; don't edit it.",
  });
  assert.ok(SECTION_6.includes(preset.forms.header.slice(2)));
  assert.ok(
    preset.titlePrefix.test("Bug: x") && preset.titlePrefix.test("[task] x") && preset.titlePrefix.test("feat(x): y"),
  );
  assert.ok(!preset.titlePrefix.test("Fix the login page"));
});

test("a config of the preset and the project's areas is sound; a project's kinds, protected labels and file join it", () => {
  assert.deepEqual(configProblems(preset), []);
  assert.equal(preset.protectedLabels, undefined);
  assert.equal(preset.knownDebt, undefined);
  const obligation = {
    id: "obligation",
    name: "Obligation",
    about: "Something owed",
    sections: preset.kinds[4]!.sections,
  };
  const own = housePreset(
    { areas: AREAS, kinds: [obligation], protectedLabels: ["security"], knownDebt: "debt.json" },
    "1.0.0",
  );
  assert.deepEqual(own.kinds.map((k) => k.id).slice(-2), ["spike", "obligation"]);
  assert.deepEqual([own.protectedLabels, own.knownDebt], [["security"], "debt.json"]);
  assert.deepEqual(configProblems(own), []);
});
