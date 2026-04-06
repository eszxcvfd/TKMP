import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createInitialProcurementInboundPlanFormState,
  validateProcurementInboundPlanForm,
} from "./create-inbound-plan.form.js";

describe("procurement inbound plan form", () => {
  it("initializes with 5 empty line items", () => {
    const state = createInitialProcurementInboundPlanFormState();
    assert.equal(state.items.length, 5);
    assert.equal(state.confirmationAction, "confirm");
  });

  it("returns validation errors for incomplete form", () => {
    const state = createInitialProcurementInboundPlanFormState();
    const result = validateProcurementInboundPlanForm(state);

    assert.equal(result.success, false);
    if (result.success) return;
    assert.ok((result.errors ?? []).includes("Ngày nhập dự kiến là bắt buộc"));
    assert.ok((result.errors ?? []).includes("Nhà cung cấp là bắt buộc"));
  });

  it("accepts valid form data", () => {
    const result = validateProcurementInboundPlanForm({
      expectedInboundDate: "2026-04-15",
      supplierId: "SUP-001",
      note: "test",
      confirmationAction: "confirm",
      items: [
        { itemId: "ITEM-001", quantity: 1 },
        { itemId: "ITEM-002", quantity: 1 },
        { itemId: "ITEM-003", quantity: 1 },
        { itemId: "ITEM-004", quantity: 1 },
        { itemId: "ITEM-005", quantity: 1 },
      ],
    });

    assert.equal(result.success, true);
  });
});
