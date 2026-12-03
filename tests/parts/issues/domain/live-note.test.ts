/** Tests of the one comment the live check keeps on an issue (spec §3, `check --live`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { IssueFinding } from "../../../../src/parts/issues/domain/finding.ts";
import { judgement, MARKER, noteText } from "../../../../src/parts/issues/domain/live-note.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";

const wrong: IssueFinding = {
  why: "#2's title starts with a prefix",
  source: "s",
  fix: "drop it",
  rule: "title",
  missing: false,
};
const missing: IssueFinding = { why: "#2 has no parent", source: "s", fix: "add one", rule: "parent", missing: true };

test("the comment opens with the marker and lists every finding with its fix, or says the issue keeps every rule", () => {
  assert.equal(
    noteText([wrong, missing], ISSUES),
    `${MARKER}\nThis issue breaks 2 rules of \`docs/issue-rules.md\`:\n\n- #2's title starts with a prefix. Fix: drop it.\n- #2 has no parent. Fix: add one.\n\nChecked by \`agent-harness issues check --live\`; this comment changes as the issue does.\n`,
  );
  assert.match(noteText([wrong], ISSUES), /breaks a rule of/);
  assert.equal(noteText([], ISSUES), `${MARKER}\nThis issue keeps every rule of \`docs/issue-rules.md\` now.\n`);
});

test("a broken issue gets a comment; the same findings write nothing; a fixed issue's comment says so", () => {
  const first = judgement([wrong], null, false, ISSUES);
  assert.deepEqual(first, { report: [wrong], write: noteText([wrong], ISSUES) });
  assert.equal(judgement([wrong], first.write, false, ISSUES).write, null);
  assert.equal(judgement([], first.write, false, ISSUES).write, noteText([], ISSUES));
  assert.deepEqual(judgement([], null, false, ISSUES), { report: [], write: null });
});

test("an issue event leaves alone an issue with no comment whose findings are all missing; the daily run doesn't", () => {
  assert.deepEqual(judgement([missing], null, true, ISSUES), { report: [], write: null });
  assert.equal(judgement([missing], null, false, ISSUES).report.length, 1);
  assert.equal(judgement([missing, wrong], null, true, ISSUES).report.length, 2);
  const commented = noteText([wrong], ISSUES);
  assert.equal(judgement([missing], commented, true, ISSUES).write, noteText([missing], ISSUES));
});

test("a secret a finding quotes, as from a title, is blanked in the comment", () => {
  const token = ["ghp", "f".repeat(36)].join("_");
  const quoting = { ...wrong, why: `#2's title "Bug: use ${token}" starts with a prefix` };
  const text = noteText([quoting], ISSUES);
  assert.ok(!text.includes(token));
  assert.match(text, /title "Bug: use \[secret\]" starts with a prefix/);
});

test("a rules file that is a link is named as a link", () => {
  const linked = { ...ISSUES, rulesFile: "https://example.test/rules#6" };
  assert.match(noteText([wrong], linked), /breaks a rule of \[the issue rules\]\(https:\/\/example\.test\/rules#6\):/);
  assert.match(noteText([], linked), /keeps every rule of \[the issue rules\]\(https:\/\/example\.test\/rules#6\) now/);
});
