/** Tests of the label sync's plan (spec §3, `labels-sync`, changed: protected labels). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { allLabels } from "../../../../src/parts/issues/domain/labels.ts";
import { describeAction, planLabels } from "../../../../src/parts/issues/domain/label-plan.ts";
import { ISSUES } from "../../../fixtures/issues-config.ts";
import { labelsOf } from "../../../fixtures/fake-tracker.ts";

const exact = labelsOf(allLabels(ISSUES));

test("labels that match the config need no change; color case doesn't count", () => {
  assert.deepEqual(planLabels(exact, ISSUES), []);
  assert.deepEqual(
    planLabels(
      exact.map((l) => ({ ...l, color: l.color.toUpperCase() })),
      ISSUES,
    ),
    [],
  );
});

test("create what is missing, edit what differs, delete every other label", () => {
  const have = [
    ...exact
      .filter((l) => l.name !== "who:owner")
      .map((l) => (l.name === "area:search" ? { ...l, description: "Old" } : l)),
    { name: "bug", color: "d73a4a", description: "Something isn't working" },
  ];
  assert.deepEqual(planLabels(have, ISSUES), [
    { op: "edit", name: "area:search", color: "0e8a16", description: "Search" },
    { op: "create", name: "who:owner", color: "1d76db", description: "The owner" },
    { op: "delete", name: "bug" },
  ]);
});

test("protected labels are never changed or deleted (changed)", () => {
  const have = [
    ...exact,
    { name: "security", color: "ee0701", description: "" },
    { name: "release: pending", color: "ededed", description: "" },
  ];
  assert.deepEqual(planLabels(have, ISSUES), []);
});

test("each change reads as one line", () => {
  assert.equal(describeAction({ op: "delete", name: "bug" }), "delete bug");
  assert.equal(
    describeAction({ op: "create", name: "who:owner", color: "1d76db", description: "The owner" }),
    "create who:owner (#1d76db): The owner",
  );
});
