/** Tests of the issues part's commands as the CLI wires them, short of GitHub. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { runIssues } from "../../src/cli/issues.ts";
import { ISSUES } from "../fixtures/issues-config.ts";
import { tempProject } from "../fixtures/project.ts";

test("an unknown or missing action is a misuse that lists the actions", () => {
  for (const [args, why] of [
    [["fix"], 'no action "fix"'],
    [[], "name an action"],
  ] as const) {
    const exit = runIssues([...args], { issues: ISSUES }, ".");
    assert.equal(exit.code, 2);
    assert.equal(exit.lines[0], why);
    assert.match(exit.lines[2]!, /^Usage: agent-harness issues <action>\n {2}new <kind>/);
  }
});

test("a config without an issues section turns the part off; an unsound one is refused before the command runs", () => {
  assert.deepEqual(runIssues(["check"], {}, "."), {
    code: 1,
    lines: ["the issues part is off: add an `issues` section to agent-harness.config.ts"],
  });
  assert.deepEqual(runIssues(["check"], { issues: { ...ISSUES, parentKind: "epic" } }, "."), {
    code: 1,
    lines: ['agent-harness.config.ts: issues.parentKind: "epic" is none of the kinds; name one of them'],
  });
});

test("forms then check, on the project's files; a flag an action doesn't take is a misuse", () => {
  const root = tempProject();
  assert.equal(runIssues(["check"], { issues: ISSUES }, root).code, 1, "no forms yet");
  assert.equal(runIssues(["forms"], { issues: ISSUES }, root).code, 0);
  assert.deepEqual(runIssues(["check"], { issues: ISSUES }, root), {
    code: 0,
    lines: ["the config is sound, its rule sentences are written, and 4 forms match it"],
  });
  const misused = runIssues(["forms", "--force"], { issues: ISSUES }, root);
  assert.equal(misused.code, 2);
  assert.match(misused.lines[0]!, /Unknown option '--force'/);
  assert.deepEqual(
    runIssues(["check", "--live", "--issue", "x"], { issues: ISSUES }, root).lines[0],
    "--issue takes an issue number",
  );
  fs.rmSync(root, { recursive: true });
});

test("new: arguments that don't make a draft are a misuse with the usage made from the config", () => {
  const exit = runIssues(["new", "task", "--what=x"], { issues: ISSUES }, ".");
  assert.equal(exit.code, 2);
  assert.equal(exit.lines[0], "give the issue a --title");
  assert.match(exit.lines[2]!, /^Usage: agent-harness issues new <kind>/);
});
