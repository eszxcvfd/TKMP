export const procurementModule = {
  name: "procurement",
  layers: ["presentation", "application", "domain", "ports", "infrastructure", "contracts"] as const,
} as const;

export { createInboundPlan } from "./application/create-inbound-plan.js";
export { calculateInboundPlanEditability } from "./application/inbound-plan-editability.js";

export type {
  ClockPort,
  CreateInboundPlanDependencies,
  CreateInboundPlanInput,
  CreateInboundPlanItemInput,
  CreateInboundPlanRecord,
  CreateInboundPlanResult,
  CreateInboundPlanSuccess,
  CreateInboundPlanValidationFailure,
  InboundPlanEditability,
  ProcurementCatalogPort,
  ProcurementPlanCodeGeneratorPort,
  ProcurementPlanRepositoryPort,
  ProcurementUnitOfWorkPort,
  ValidationError,
} from "./application/create-inbound-plan.types.js";
