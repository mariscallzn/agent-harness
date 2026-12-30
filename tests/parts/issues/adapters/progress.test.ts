/** Tests of the progress lines of a long run (spec §3, `check --live`), on a clock the calls themselves move. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { withProgress } from "../../../../src/parts/issues/adapters/progress.ts";

/** Makes `calls` calls of `seconds` each, and returns the lines said, each with when. */
function run(calls: number, seconds: number): Array<[number, string]> {
  let now = 0;
  const said: Array<[number, string]> = [];
  const call = withProgress(
    (n: number) => ((now += seconds), n * 2),
    { now: () => new Date(now * 1000) },
    (line) => said.push([now, line]),
  );
  for (let i = 0; i < calls; i++) assert.equal(call(i), i * 2, "the call's answer comes back as it is");
  return said;
}

test("a long run says how far it is, never more than 10 seconds apart", () => {
  assert.deepEqual(run(60, 1)[0], [2, "still running: 2 GitHub calls done"]);
  for (const seconds of [0.5, 1, 1.9, 6, 8]) {
    const times = [0, ...run(60, seconds).map(([at]) => at), 60 * seconds];
    assert.ok(
      times.slice(1).every((t, i) => t - times[i]! <= 10),
      `calls of ${seconds} seconds`,
    );
  }
});

test("a short run says nothing", () => {
  assert.deepEqual(run(3, 0.5), []);
});
