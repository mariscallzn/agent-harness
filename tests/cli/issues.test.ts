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
  const misuse = (...args: string[]): string => runIssues(args, { issues: ISSUES }, root).lines[0]!;
  assert.equal(misuse("check", "--live", "--issue", "x"), "--issue takes an issue number");
  assert.equal(misuse("check", "--record-debt"), "--issue, --event, --record-debt and --dry-run need --live");
  assert.equal(misuse("check", "--dry-run"), "--issue, --event, --record-debt and --dry-run need --live");
  assert.equal(misuse("check", "--live", "--event"), "--event needs --issue: the issue the event is about");
  assert.equal(
    misuse("check", "--live", "--record-debt", "--dry-run"),
    "--record-debt writes a file; leave out --dry-run",
  );
  assert.equal(
    misuse("check", "--live", "--issue", "2", "--record-debt"),
    "--record-debt records every open issue; leave out --issue",
  );
  assert.equal(misuse("tree", "--since", "yesterday"), "--since takes a day as YYYY-MM-DD");
  fs.rmSync(root, { recursive: true });
});

test("new: arguments that don't make a draft are a misuse with the usage made from the config", () => {
  const exit = runIssues(["new", "task", "--what=x"], { issues: ISSUES }, ".");
  assert.equal(exit.code, 2);
  assert.equal(exit.lines[0], "give the issue a --title");
  assert.match(exit.lines[2]!, /^Usage: agent-harness issues new <kind>/);
  const anonymous = runIssues(["new", "task", "--title", "t", "--what=x"], { issues: ISSUES }, ".");
  assert.equal(anonymous.lines[0], "name who files it: --filed-by owner | claude");
});
