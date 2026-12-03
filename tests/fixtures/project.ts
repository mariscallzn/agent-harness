/**
 * A made-up project in a temporary folder, for the CLI's tests: its `agent-harness.config.ts` re-exports the fixture
 * config, and its rules file states the sentences it quotes. Forms are written by the tests that need them.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { RULES_FILE, RULES_TEXT } from "./issues-config.ts";

export function tempProject(
  config = `export { default } from "${pathToFileURL(path.join(import.meta.dirname, "issues-config.ts")).href}";\n`,
): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "agent-harness-project-"));
  fs.writeFileSync(path.join(root, "agent-harness.config.ts"), config);
  fs.mkdirSync(path.join(root, path.dirname(RULES_FILE)), { recursive: true });
  fs.writeFileSync(path.join(root, RULES_FILE), RULES_TEXT);
  return root;
}
