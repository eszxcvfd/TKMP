export interface CreateInboundPlanItemInput {
  itemId: string;
  quantity: number;
}

export interface CreateInboundPlanInput {
  isAuthenticated: boolean;
  permissions: string[];
  expectedInboundDate: string;
  supplierId: string;
  items: CreateInboundPlanItemInput[];
  note?: string;
  createdBy: string;
  createdByDepartment: string;
  correlationId: string;
  confirmationAction: "confirm" | "cancel";
}

export interface CreateInboundPlanRecord {
  id: string;
  planCode: string;
  expectedInboundDate: string;
  supplierId: string;
  items: CreateInboundPlanItemInput[];
  note?: string;
  createdAt: string;
  createdBy: string;
  createdByDepartment: string;
  status: "CHO_PHE_DUYET";
  editLockedAt: string;
}

export interface CreateInboundPlanSuccess {
  success: true;
  planCode: string;
  status: "CHO_PHE_DUYET";
  record: CreateInboundPlanRecord;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface CreateInboundPlanValidationFailure {
  success: false;
  type: "VALIDATION_ERROR";
  errors: ValidationError[];
}

export interface CreateInboundPlanCancelled {
  success: false;
  type: "CANCELLED";
  message: string;
}

export interface CreateInboundPlanAuthFailure {
  success: false;
  type: "AUTH_ERROR";
  message: string;
}

export interface CreateInboundPlanPersistenceFailure {
  success: false;
  type: "PERSISTENCE_ERROR";
  message: string;
}

export type CreateInboundPlanResult =
  | CreateInboundPlanSuccess
  | CreateInboundPlanValidationFailure
  | CreateInboundPlanAuthFailure
  | CreateInboundPlanCancelled
  | CreateInboundPlanPersistenceFailure;

export interface InboundPlanEditability {
  editable: boolean;
  lockedAt: string;
}

export interface ProcurementPlanCodeGeneratorPort {
  nextCode(now: Date): string;
}

export interface ProcurementCatalogPort {
  allItemsExist(itemIds: string[]): Promise<boolean>;
  supplierExists(supplierId: string): Promise<boolean>;
}

export interface ProcurementPlanRepositoryPort {
  save(record: CreateInboundPlanRecord): Promise<void>;
  findByCode(planCode: string): Promise<CreateInboundPlanRecord | null>;
}

export interface ProcurementUnitOfWorkPort {
  execute<T>(work: () => Promise<T>): Promise<T>;
}

export interface ClockPort {
  now(): Date;
}

export interface CreateInboundPlanDependencies {
  codeGenerator: ProcurementPlanCodeGeneratorPort;
  catalog: ProcurementCatalogPort;
  repository: ProcurementPlanRepositoryPort;
  unitOfWork: ProcurementUnitOfWorkPort;
  clock: ClockPort;
  uuid: () => string;
}
