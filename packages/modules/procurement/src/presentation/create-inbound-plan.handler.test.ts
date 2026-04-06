import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createInboundPlanHandler,
  mapRequestToInput,
  runUseCase,
} from "./create-inbound-plan.handler.js";
import type {
  CreateInboundPlanDependencies,
  CreateInboundPlanRecord,
} from "../application/create-inbound-plan.types.js";

function buildDependencies(overrides: Partial<CreateInboundPlanDependencies> = {}): CreateInboundPlanDependencies {
  return {
    codeGenerator: { nextCode: () => "P01-20260406-0001" },
    catalog: {
      supplierExists: async () => true,
      allItemsExist: async () => true,
    },
    repository: {
      save: async (_record: CreateInboundPlanRecord) => undefined,
      findByCode: async () => null,
    },
    unitOfWork: {
      execute: async <T>(work: () => Promise<T>) => work(),
    },
    clock: { now: () => new Date("2026-04-06T10:00:00.000Z") },
    uuid: () => "plan-id-001",
    ...overrides,
  };
}

function buildRequest() {
  return {
    body: {
      expectedInboundDate: "2026-04-15T10:00:00.000Z",
      supplierId: "SUP-001",
      items: [
        { itemId: "ITEM-001", quantity: 10 },
        { itemId: "ITEM-002", quantity: 10 },
        { itemId: "ITEM-003", quantity: 10 },
        { itemId: "ITEM-004", quantity: 10 },
        { itemId: "ITEM-005", quantity: 10 },
      ],
      note: "ghi chú",
      confirmationAction: "confirm" as const,
    },
    auth: {
      isAuthenticated: true,
      userId: "user-01",
      department: "QLCL",
      permissions: ["procurement.inbound-plan.create"],
    },
    correlationId: "corr-001",
  };
}

describe("createInboundPlanHandler", () => {
  it("delegates request to use case and returns 201", async () => {
    const response = await createInboundPlanHandler(buildRequest(), buildDependencies());
    assert.equal(response.status, 201);
  });

  it("maps request payload to use-case input", () => {
    const input = mapRequestToInput(buildRequest());

    assert.equal(input.isAuthenticated, true);
    assert.equal(input.createdByDepartment, "QLCL");
    assert.equal(input.items.length, 5);
    assert.equal(input.note, "ghi chú");
  });

  it("returns 201 when plan creation succeeds", async () => {
    const response = await runUseCase(buildRequest(), buildDependencies());
    assert.equal(response.status, 201);
  });

  it("returns 403 when user is unauthorized", async () => {
    const unauthorizedRequest = {
      ...buildRequest(),
      auth: {
        ...buildRequest().auth,
        permissions: [],
      },
    };

    const response = await runUseCase(unauthorizedRequest, buildDependencies());
    assert.equal(response.status, 403);
  });

  it("returns 400 for invalid input", async () => {
    const invalidRequest = {
      ...buildRequest(),
      body: {
        ...buildRequest().body,
        items: [{ itemId: "ITEM-001", quantity: 1 }],
      },
    };

    const response = await runUseCase(invalidRequest, buildDependencies());
    assert.equal(response.status, 400);
  });

  it("returns 200 for cancelled operation", async () => {
    const canceledRequest = {
      ...buildRequest(),
      body: {
        ...buildRequest().body,
        confirmationAction: "cancel" as const,
      },
    };

    const response = await runUseCase(canceledRequest, buildDependencies());
    assert.equal(response.status, 200);
  });

  it("returns 500 when persistence fails", async () => {
    const response = await runUseCase(
      buildRequest(),
      buildDependencies({
        repository: {
          save: async () => {
            throw new Error("db down");
          },
          findByCode: async () => null,
        },
      }),
    );

    assert.equal(response.status, 500);
  });
});
