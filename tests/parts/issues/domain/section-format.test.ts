/** Tests of the formats a section may require (spec §1, `items` and `date`; spec §2, rule 4). */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Section } from "../../../../src/parts/issues/domain/config.ts";
import { dayOf, formatProblem } from "../../../../src/parts/issues/domain/section-format.ts";

const base: Section = { id: "s", label: "S", about: "s", required: true };
const list: Section = { ...base, items: true };
const ears: Section = { ...base, items: { pattern: /^(The|When)\b.*\bshall\b/ } };
const due: Section = { ...base, date: { warnDays: 2 } };

test("a day is YYYY-MM-DD naming a real day", () => {
  assert.deepEqual(dayOf(" 2026-12-05 "), new Date("2026-12-05T00:00:00Z"));
  assert.equal(dayOf("2026-02-29"), null);
  assert.equal(dayOf("2028-02-29")?.toISOString(), "2028-02-29T00:00:00.000Z");
  assert.equal(dayOf("2026-12-5"), null);
  assert.equal(dayOf("by 2026-12-05"), null);
});

test("a checklist's every non-empty line is a - [ ] or - [x] item", () => {
  assert.equal(formatProblem("- [ ] a\n\n  - [x] b", list), null);
  assert.deepEqual(formatProblem("- [ ] a\nb\n* c", list), {
    what: "has 2 lines that aren't a checklist item",
    fix: 'start every line with "- [ ] " or "- [x] "',
  });
  assert.equal(formatProblem("- [X] a", list)?.what, "has 1 line that isn't a checklist item");
  assert.equal(formatProblem("- [ ]", list)?.what, "has 1 line that isn't a checklist item", "an item needs text");
});

test("with a pattern, each item's text after the box matches it", () => {
  assert.equal(formatProblem("- [ ] When it rains, the app shall warn\n- [x] The app shall log", ears), null);
  assert.deepEqual(formatProblem("- [ ] When it rains, the app shall warn\n- [ ] It logs\n- [ ] Done", ears), {
    what: "has 2 of 3 items not matching /^(The|When)\\b.*\\bshall\\b/",
    fix: "write each item to match it",
  });
});

test("a pattern with the g or y flag is tested the same for every item", () => {
  const sticky: Section = { ...base, items: { pattern: /shall/g } };
  assert.equal(formatProblem("- [ ] It shall a\n- [ ] It shall a\n- [ ] It shall a", sticky), null);
  assert.equal(
    formatProblem("- [ ] It will", { ...base, items: { pattern: /shall/y } })?.what,
    "has 1 of 1 items not matching /shall/y",
  );
});

test("a date section holds one date; a section with no format keeps any text", () => {
  assert.equal(formatProblem("2026-12-05", due), null);
  assert.deepEqual(formatProblem("next week", due), {
    what: "doesn't hold one date",
    fix: "write one date as YYYY-MM-DD",
  });
  assert.equal(formatProblem("anything\nat all", base), null);
});
