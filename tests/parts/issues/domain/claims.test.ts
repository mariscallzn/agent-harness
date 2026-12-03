/** Tests of the daily run's warning about likely abandoned claims (spec §3, `check --live`). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { claimLabel, lastActivity, staleLine } from "../../../../src/parts/issues/domain/claims.ts";
import { MARKER } from "../../../../src/parts/issues/domain/live-note.ts";
import { ISSUES, TASK, TASK_BODY } from "../../../fixtures/issues-config.ts";

const NOW = new Date("2026-12-03T12:00:00Z");
const ago = (hours: number): Date => new Date(NOW.getTime() - hours * 3600_000);
const issue = { number: 4, title: "Search", body: TASK_BODY, labels: TASK, parent: null };

test("the claim's label is the status family's claim value", () => {
  assert.equal(claimLabel(ISSUES), "status:in-progress");
  assert.equal(claimLabel({ ...ISSUES, labelSeparator: ": " }), "status: in-progress");
});

test("activity is the latest of the claim label's event and any comment but the live check's own", () => {
  const activity = {
    labeled: [
      { label: "status:in-progress", at: ago(40) },
      { label: "status:in-progress", at: ago(30) },
      { label: "area:search", at: ago(1) },
    ],
    comments: [
      { body: "on it", at: ago(35) },
      { body: `${MARKER}\nThis issue keeps every rule`, at: ago(2) },
    ],
  };
  assert.deepEqual(lastActivity(activity, ISSUES, MARKER), ago(30));
  assert.deepEqual(
    lastActivity({ ...activity, comments: [{ body: "done soon", at: ago(3) }] }, ISSUES, MARKER),
    ago(3),
  );
  assert.equal(lastActivity({ labeled: [], comments: [] }, ISSUES, MARKER), null);
});

test("a claim is stale after more than the claim's hours without activity, or with none on record", () => {
  assert.equal(staleLine(issue, ago(24), ISSUES, NOW), null);
  assert.equal(
    staleLine(issue, ago(24.5), ISSUES, NOW),
    "#4 Search: claimed (`status:in-progress`) with no activity for 24 hours; likely abandoned",
    "past the hours by any amount",
  );
  assert.equal(
    staleLine(issue, ago(25), ISSUES, NOW),
    "#4 Search: claimed (`status:in-progress`) with no activity for 25 hours; likely abandoned",
  );
  assert.equal(
    staleLine(issue, null, ISSUES, NOW),
    "#4 Search: claimed (`status:in-progress`) with no activity on record; likely abandoned",
  );
});
