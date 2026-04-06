import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { calculateInboundPlanEditability } from "./inbound-plan-editability.js";

describe("calculateInboundPlanEditability", () => {
  it("keeps plan editable within 30 minutes", () => {
    const result = calculateInboundPlanEditability(
      "2026-04-06T10:00:00.000Z",
      new Date("2026-04-06T10:29:59.000Z"),
    );

    assert.equal(result.editable, true);
    assert.equal(result.lockedAt, "2026-04-06T10:30:00.000Z");
  });

  it("locks plan after 30 minutes", () => {
    const result = calculateInboundPlanEditability(
      "2026-04-06T10:00:00.000Z",
      new Date("2026-04-06T10:30:01.000Z"),
    );

    assert.equal(result.editable, false);
    assert.equal(result.lockedAt, "2026-04-06T10:30:00.000Z");
  });
});
