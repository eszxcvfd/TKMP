import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { createInboundPlan } from "./create-inbound-plan.js";
import type {
  CreateInboundPlanDependencies,
  CreateInboundPlanInput,
  CreateInboundPlanRecord,
  ProcurementCatalogPort,
  ProcurementPlanCodeGeneratorPort,
  ProcurementPlanRepositoryPort,
  ProcurementUnitOfWorkPort,
  ClockPort,
} from "./create-inbound-plan.types.js";

const fixedNow = new Date("2026-04-06T10:00:00.000Z");

class InMemoryRepository implements ProcurementPlanRepositoryPort {
  public records = new Map<string, CreateInboundPlanRecord>();

  async save(record: CreateInboundPlanRecord): Promise<void> {
    this.records.set(record.planCode, record);
  }

  async findByCode(planCode: string): Promise<CreateInboundPlanRecord | null> {
    return this.records.get(planCode) ?? null;
  }
}

class PassThroughUnitOfWork implements ProcurementUnitOfWorkPort {
  async execute<T>(work: () => Promise<T>): Promise<T> {
    return work();
  }
}

class FixedClock implements ClockPort {
  now(): Date {
    return new Date(fixedNow);
  }
}

class FixedCodeGenerator implements ProcurementPlanCodeGeneratorPort {
  nextCode(): string {
    return "P01-20260406-0001";
  }
}

class AcceptingCatalog implements ProcurementCatalogPort {
  async allItemsExist(): Promise<boolean> {
    return true;
  }

  async supplierExists(): Promise<boolean> {
    return true;
  }
}

function buildValidInput(overrides: Partial<CreateInboundPlanInput> = {}): CreateInboundPlanInput {
  return {
    isAuthenticated: true,
    permissions: ["procurement.inbound-plan.create"],
    expectedInboundDate: "2026-04-15T10:00:00.000Z",
    supplierId: "SUP-001",
    items: [
      { itemId: "ITEM-001", quantity: 10 },
      { itemId: "ITEM-002", quantity: 8 },
      { itemId: "ITEM-003", quantity: 12 },
      { itemId: "ITEM-004", quantity: 6 },
      { itemId: "ITEM-005", quantity: 5 },
    ],
    note: "Kế hoạch nhập tuần 3",
    createdBy: "user-qlcl-01",
    createdByDepartment: "QLCL",
    correlationId: "corr-001",
    confirmationAction: "confirm",
    ...overrides,
  };
}

function buildDependencies(
  overrides: Partial<CreateInboundPlanDependencies> = {},
): CreateInboundPlanDependencies {
  return {
    codeGenerator: new FixedCodeGenerator(),
    catalog: new AcceptingCatalog(),
    repository: new InMemoryRepository(),
    unitOfWork: new PassThroughUnitOfWork(),
    clock: new FixedClock(),
    uuid: () => "plan-id-001",
    ...overrides,
  };
}

describe("createInboundPlan", () => {
  it("returns AUTH_ERROR when user is not authenticated", async () => {
    const result = await createInboundPlan(
      buildValidInput({ isAuthenticated: false }),
      buildDependencies(),
    );

    assert.equal(result.success, false);
    if (result.success) return;
    assert.equal(result.type, "AUTH_ERROR");
  });

  it("returns AUTH_ERROR when create permission is missing", async () => {
    const result = await createInboundPlan(
      buildValidInput({ permissions: [] }),
      buildDependencies(),
    );

    assert.equal(result.success, false);
    if (result.success) return;
    assert.equal(result.type, "AUTH_ERROR");
  });

  it("creates plan successfully with CHO_PHE_DUYET status", async () => {
    const input = buildValidInput();
    const repository = new InMemoryRepository();
    const result = await createInboundPlan(input, buildDependencies({ repository }));

    assert.equal(result.success, true);
    if (!result.success) return;
    assert.equal(result.planCode, "P01-20260406-0001");
    assert.equal(result.status, "CHO_PHE_DUYET");
    assert.equal(result.record.editLockedAt, "2026-04-06T10:30:00.000Z");

    const persisted = await repository.findByCode(result.planCode);
    assert.ok(persisted);
    assert.equal(persisted?.status, "CHO_PHE_DUYET");
  });

  it("returns CANCELLED and does not persist when confirmation action is cancel", async () => {
    const repository = new InMemoryRepository();
    const input = buildValidInput({ confirmationAction: "cancel" });

    const result = await createInboundPlan(input, buildDependencies({ repository }));

    assert.equal(result.success, false);
    if (result.success) return;
    assert.equal(result.type, "CANCELLED");
    assert.equal(repository.records.size, 0);
  });

  it("returns validation errors for invalid payload", async () => {
    const input = buildValidInput({
      expectedInboundDate: "2026-04-10T10:00:00.000Z",
      items: [
        { itemId: "ITEM-001", quantity: 1 },
        { itemId: "ITEM-002", quantity: 1 },
      ],
      supplierId: "",
      createdByDepartment: "PROCUREMENT",
    });

    const result = await createInboundPlan(input, buildDependencies());

    assert.equal(result.success, false);
    if (result.success) return;
    assert.equal(result.type, "VALIDATION_ERROR");
    assert.ok(result.errors.some((e) => e.field === "expectedInboundDate"));
    assert.ok(result.errors.some((e) => e.field === "items"));
    assert.ok(result.errors.some((e) => e.field === "supplierId"));
    assert.ok(result.errors.some((e) => e.field === "createdByDepartment"));
  });

  it("returns validation error when supplier or item does not exist", async () => {
    const missingCatalog: ProcurementCatalogPort = {
      allItemsExist: async () => false,
      supplierExists: async () => false,
    };

    const result = await createInboundPlan(
      buildValidInput(),
      buildDependencies({ catalog: missingCatalog }),
    );

    assert.equal(result.success, false);
    if (result.success) return;
    assert.equal(result.type, "VALIDATION_ERROR");
    assert.ok(result.errors.some((e) => e.field === "supplierId"));
    assert.ok(result.errors.some((e) => e.field === "items"));
  });

  it("returns persistence error and does not leave partial data when save fails", async () => {
    const failingRepository: ProcurementPlanRepositoryPort = {
      save: async () => {
        throw new Error("db down");
      },
      findByCode: async () => null,
    };

    const result = await createInboundPlan(
      buildValidInput(),
      buildDependencies({ repository: failingRepository }),
    );

    assert.equal(result.success, false);
    if (result.success) return;
    assert.equal(result.type, "PERSISTENCE_ERROR");
  });

  it("runs save inside unit-of-work transaction boundary", async () => {
    let executeCalls = 0;
    let saveCalls = 0;

    const unitOfWork: ProcurementUnitOfWorkPort = {
      execute: async <T>(work: () => Promise<T>): Promise<T> => {
        executeCalls += 1;
        return work();
      },
    };

    const repository: ProcurementPlanRepositoryPort = {
      save: async (_record: CreateInboundPlanRecord): Promise<void> => {
        saveCalls += 1;
      },
      findByCode: async () => null,
    };

    await createInboundPlan(
      buildValidInput(),
      buildDependencies({ unitOfWork, repository }),
    );

    assert.equal(executeCalls, 1);
    assert.equal(saveCalls, 1);
  });
});
