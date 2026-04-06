import type {
  CreateInboundPlanRecord,
  CreateInboundPlanDependencies,
  CreateInboundPlanInput,
  CreateInboundPlanResult,
  ValidationError,
} from "./create-inbound-plan.types.js";

export async function createInboundPlan(
  input: CreateInboundPlanInput,
  dependencies: CreateInboundPlanDependencies,
): Promise<CreateInboundPlanResult> {
  if (!input.isAuthenticated) {
    return {
      success: false,
      type: "AUTH_ERROR",
      message: "Người dùng chưa được xác thực.",
    };
  }

  if (!input.permissions.includes("procurement.inbound-plan.create")) {
    return {
      success: false,
      type: "AUTH_ERROR",
      message: "Người dùng không có quyền tạo kế hoạch nhập hàng.",
    };
  }

  if (input.confirmationAction === "cancel") {
    return {
      success: false,
      type: "CANCELLED",
      message: "Đã hủy thao tác tạo kế hoạch nhập hàng.",
    };
  }

  const now = dependencies.clock.now();
  const validationErrors = validateInput(input, now);

  if (validationErrors.length === 0) {
    const [supplierExists, allItemsExist] = await Promise.all([
      dependencies.catalog.supplierExists(input.supplierId),
      dependencies.catalog.allItemsExist(input.items.map((item) => item.itemId)),
    ]);

    if (!supplierExists) {
      validationErrors.push({
        field: "supplierId",
        message: "Nhà cung cấp không tồn tại trên hệ thống.",
      });
    }

    if (!allItemsExist) {
      validationErrors.push({
        field: "items",
        message: "Một hoặc nhiều mặt hàng không tồn tại trong danh mục.",
      });
    }
  }

  if (validationErrors.length > 0) {
    return {
      success: false,
      type: "VALIDATION_ERROR",
      errors: validationErrors,
    };
  }

  const createdAt = now.toISOString();
  const editLockedAt = new Date(now.getTime() + 30 * 60 * 1000).toISOString();
  const planCode = dependencies.codeGenerator.nextCode(now);

  const record: CreateInboundPlanRecord = {
    id: dependencies.uuid(),
    planCode,
    expectedInboundDate: input.expectedInboundDate,
    supplierId: input.supplierId,
    items: input.items,
    createdAt,
    createdBy: input.createdBy,
    createdByDepartment: input.createdByDepartment,
    status: "CHO_PHE_DUYET" as const,
    editLockedAt,
  };

  if (input.note !== undefined) {
    record.note = input.note;
  }

  try {
    await dependencies.unitOfWork.execute(async () => {
      await dependencies.repository.save(record);
    });

    return {
      success: true,
      planCode,
      status: "CHO_PHE_DUYET",
      record,
    };
  } catch {
    return {
      success: false,
      type: "PERSISTENCE_ERROR",
      message: "Lưu kế hoạch thất bại. Vui lòng thử lại.",
    };
  }
}

function validateInput(input: CreateInboundPlanInput, now: Date): ValidationError[] {
  const errors: ValidationError[] = [];

  if (input.createdByDepartment !== "QLCL") {
    errors.push({
      field: "createdByDepartment",
      message: "Chỉ người dùng thuộc Phòng QLCL mới được tạo kế hoạch nhập hàng.",
    });
  }

  if (input.createdBy.trim().length === 0) {
    errors.push({
      field: "createdBy",
      message: "Thông tin người tạo là bắt buộc.",
    });
  }

  if (input.supplierId.trim().length === 0) {
    errors.push({
      field: "supplierId",
      message: "Nhà cung cấp là bắt buộc.",
    });
  }

  const expectedDate = new Date(input.expectedInboundDate);
  if (Number.isNaN(expectedDate.getTime())) {
    errors.push({
      field: "expectedInboundDate",
      message: "Ngày nhập dự kiến không hợp lệ.",
    });
  } else {
    const minAllowedDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    if (expectedDate.getTime() < minAllowedDate.getTime()) {
      errors.push({
        field: "expectedInboundDate",
        message: "Ngày nhập dự kiến phải sau ngày tạo kế hoạch ít nhất 7 ngày.",
      });
    }
  }

  if (input.items.length < 5) {
    errors.push({
      field: "items",
      message: "Kế hoạch phải có tối thiểu 5 mặt hàng.",
    });
  }

  input.items.forEach((item, index) => {
    if (item.itemId.trim().length === 0) {
      errors.push({
        field: `items[${index}].itemId`,
        message: "Mã mặt hàng là bắt buộc.",
      });
    }

    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      errors.push({
        field: `items[${index}].quantity`,
        message: "Số lượng phải là số dương.",
      });
    }
  });

  return errors;
}
