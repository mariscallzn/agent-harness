/** Tests of the system clock: the one place the issues part reads the time. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { systemClock } from "../../../../src/parts/issues/adapters/clock.ts";

test("now is the system's time", () => {
  const before = Date.now();
  const now = systemClock.now().getTime();
  assert.ok(now >= before && now <= Date.now());
});
