/** Tests of how a command ends. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { fromReport, misuse } from "../../src/cli/exit.ts";

test("a report ends 0 when it succeeded and 1 when not; a misused command ends 2 with how to call it", () => {
  assert.deepEqual(fromReport({ ok: true, lines: ["a"] }), { code: 0, lines: ["a"] });
  assert.deepEqual(fromReport({ ok: false, lines: ["b"] }), { code: 1, lines: ["b"] });
  assert.deepEqual(misuse("no title", "Usage: x"), { code: 2, lines: ["no title", "", "Usage: x"] });
});
