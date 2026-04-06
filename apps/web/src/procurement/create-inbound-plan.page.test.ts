import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { renderCreateInboundPlanPage } from "./create-inbound-plan.page.js";

describe("renderCreateInboundPlanPage", () => {
  it("renders a simple procurement inbound plan form", () => {
    const html = renderCreateInboundPlanPage();

    assert.ok(html.includes("Tạo kế hoạch nhập hàng"));
    assert.ok(html.includes("name=\"expectedInboundDate\""));
    assert.ok(html.includes("name=\"supplierId\""));
    assert.ok(html.includes("name=\"note\""));
    assert.ok(html.includes("name=\"itemId-1\""));
    assert.ok(html.includes("name=\"quantity-1\""));
    assert.ok(html.includes("Lưu kế hoạch"));
  });
});
