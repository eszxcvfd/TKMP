import { createInboundPlan } from "../application/create-inbound-plan.js";
import type {
  CreateInboundPlanDependencies,
  CreateInboundPlanInput,
} from "../application/create-inbound-plan.types.js";

export interface CreateInboundPlanHttpRequest {
  body: {
    expectedInboundDate?: string;
    supplierId?: string;
    items?: Array<{ itemId?: string; quantity?: number }>;
    note?: string;
    confirmationAction?: "confirm" | "cancel";
  };
  auth: {
    isAuthenticated: boolean;
    userId?: string;
    department?: string;
    permissions?: string[];
  };
  correlationId: string;
}

export interface CreateInboundPlanHttpResponse {
  status: number;
  body: unknown;
}

export async function createInboundPlanHandler(
  request: CreateInboundPlanHttpRequest,
  dependencies: CreateInboundPlanDependencies,
): Promise<CreateInboundPlanHttpResponse> {
  return runUseCase(request, dependencies);
}

export function mapRequestToInput(request: CreateInboundPlanHttpRequest): CreateInboundPlanInput {
  const input: CreateInboundPlanInput = {
    isAuthenticated: request.auth.isAuthenticated,
    permissions: request.auth.permissions ?? [],
    expectedInboundDate: request.body.expectedInboundDate ?? "",
    supplierId: request.body.supplierId ?? "",
    items: (request.body.items ?? []).map((item) => ({
      itemId: item.itemId ?? "",
      quantity: item.quantity ?? 0,
    })),
    createdBy: request.auth.userId ?? "",
    createdByDepartment: request.auth.department ?? "",
    correlationId: request.correlationId,
    confirmationAction: request.body.confirmationAction ?? "confirm",
  };

  if (request.body.note !== undefined) {
    input.note = request.body.note;
  }

  return input;
}

export async function runUseCase(
  request: CreateInboundPlanHttpRequest,
  dependencies: CreateInboundPlanDependencies,
): Promise<CreateInboundPlanHttpResponse> {
  const result = await createInboundPlan(mapRequestToInput(request), dependencies);

  if (result.success) {
    return { status: 201, body: result };
  }

  if (result.type === "AUTH_ERROR") {
    return { status: 403, body: result };
  }

  if (result.type === "VALIDATION_ERROR") {
    return { status: 400, body: result };
  }

  if (result.type === "CANCELLED") {
    return { status: 200, body: result };
  }

  return { status: 500, body: result };
}
