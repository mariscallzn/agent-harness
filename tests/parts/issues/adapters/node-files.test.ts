/** Tests of the project's files through Node's file system. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { nodeFiles } from "../../../../src/parts/issues/adapters/node-files.ts";

test("lists a folder's files without hidden ones, reads and writes by repo path, making folders as needed", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "agent-harness-"));
  const files = nodeFiles(root);
  assert.deepEqual(files.list("forms/"), []);
  assert.equal(files.read("forms/a.yml"), null);
  files.write("forms/b.yml", "b");
  files.write("forms/a.yml", "a");
  fs.writeFileSync(path.join(root, "forms/.DS_Store"), "");
  assert.deepEqual(files.list("forms/"), ["forms/a.yml", "forms/b.yml"]);
  assert.equal(files.read("forms/b.yml"), "b");
  fs.rmSync(root, { recursive: true });
});
