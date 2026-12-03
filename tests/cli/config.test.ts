/** Tests of loading a project's `agent-harness.config.ts` (decision 0004). */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { loadConfig } from "../../src/cli/config.ts";
import { ISSUES } from "../fixtures/issues-config.ts";
import { tempProject } from "../fixtures/project.ts";

test("loads the config's default export from the project's folder", async () => {
  const root = tempProject();
  assert.deepEqual((await loadConfig(root)).issues?.kinds, ISSUES.kinds);
  fs.rmSync(root, { recursive: true });
});

test("a missing config, or one with no default export, says how to fix it", async () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), "agent-harness-"));
  await assert.rejects(
    loadConfig(empty),
    /^Error: no agent-harness\.config\.ts in .*; run the command from the project's root$/,
  );
  const bare = tempProject("export const issues = {};\n");
  await assert.rejects(loadConfig(bare), /has no default export: export default \{ issues: … \}/);
  fs.rmSync(empty, { recursive: true });
  fs.rmSync(bare, { recursive: true });
});
