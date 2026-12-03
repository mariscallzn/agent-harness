/** Tests of `agent-harness issues labels-sync` (spec §3, `labels-sync`, changed: protected labels). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { allLabels } from "../../../../src/parts/issues/domain/labels.ts";
import { syncLabels } from "../../../../src/parts/issues/use-cases/sync-labels.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";
import { fakeTracker, labelsOf } from "../../../fixtures/fake-tracker.ts";

const have = () => [
  ...labelsOf(allLabels(ISSUES)).filter((l) => l.name !== "who:owner"),
  { name: "bug", color: "d73a4a", description: "" },
  { name: "release: tagged", color: "ededed", description: "" },
];

test("applies the plan: creates, edits and deletes, never touching a protected label", () => {
  const { tracker, writes } = fakeTracker([], have());
  assert.deepEqual(syncLabels(tracker, ISSUES, false).lines, ["create who:owner (#1d76db): The owner", "delete bug"]);
  assert.deepEqual(writes, ["create who:owner", "delete bug"]);
});

test("--dry-run prints the plan and changes nothing; matching labels need nothing", () => {
  const { tracker, writes } = fakeTracker([], have());
  assert.deepEqual(syncLabels(tracker, ISSUES, true).lines, [
    "would create who:owner (#1d76db): The owner",
    "would delete bug",
  ]);
  assert.deepEqual(writes, []);
  const exact = fakeTracker([], labelsOf(allLabels(ISSUES))).tracker;
  assert.deepEqual(syncLabels(exact, ISSUES, false).lines, ["GitHub's labels match the config"]);
});
