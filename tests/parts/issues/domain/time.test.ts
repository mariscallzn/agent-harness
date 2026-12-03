/** Tests of the lengths of time the domain counts with, and a time's day in UTC. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { DAY, HOUR, utcDay } from "../../../../src/parts/issues/domain/time.ts";

test("an hour and a day in milliseconds; a time's day is its midnight in UTC", () => {
  assert.equal(HOUR, 3_600_000);
  assert.equal(DAY, 24 * HOUR);
  assert.deepEqual(utcDay(new Date("2026-12-03T23:59:59Z")), new Date("2026-12-03T00:00:00Z"));
});
