/**
 * Tests of the `agent-harness` command itself, run as a project runs it: from the project's folder, printing to
 * stdout on success and stderr otherwise, with its exit code. No test reaches GitHub.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { tempProject } from "../fixtures/project.ts";

const MAIN = path.resolve(import.meta.dirname, "../../src/cli/main.ts");
const run = (cwd: string, ...args: string[]) => spawnSync("node", [MAIN, ...args], { cwd, encoding: "utf8" });

test("agent-harness <part> <action>: an unknown or missing part is a misuse", () => {
  const r = run(os.tmpdir(), "tickets");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /^no part "tickets"\n\nUsage: agent-harness <part> <action> …\nParts: issues\n$/);
  assert.equal(run(os.tmpdir()).status, 2);
});

test("it reads agent-harness.config.ts from the folder it runs in, and says so when there is none", () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), "agent-harness-"));
  const r = run(empty, "issues", "check");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no agent-harness\.config\.ts in .*; run the command from the project's root/);
  fs.rmSync(empty, { recursive: true });
});

test("issues forms, check and new --dry-run work end to end in a project", () => {
  const root = tempProject();
  assert.match(run(root, "issues", "forms").stdout, /^wrote \.github\/ISSUE_TEMPLATE\/umbrella\.yml\n/);
  const check = run(root, "issues", "check");
  assert.equal(check.status, 0, check.stderr);
  assert.equal(check.stdout, "the config is sound, its rule sentences are written, and 4 forms match it\n");
  const labels = ["--area", "search", "--status", "ready", "--priority", "P2", "--who", "claude"];
  const dry = run(
    root,
    "issues",
    "new",
    "task",
    "--title",
    "Add it",
    "--parent",
    "1",
    ...labels,
    "--what=x",
    "--done=- [ ] y",
    "--dry-run",
  );
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(
    dry.stdout,
    /^Dry run: nothing sent\.\nTitle: Add it\nLabels: kind:task, area:search, status:ready, priority:P2, who:claude\nParent: #1 /,
  );
  const refused = run(
    root,
    "issues",
    "new",
    "task",
    "--title",
    "Bug: it",
    ...labels,
    "--what=x",
    "--done=- [ ] y",
    "--dry-run",
  );
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /^the new issue has no parent\. docs\/issue-rules\.md: "Every issue but an umbrella/);
  fs.rmSync(root, { recursive: true });
});
