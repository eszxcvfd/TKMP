export interface ProcurementInboundPlanFormItem {
  itemId: string;
  quantity: number;
}

export interface ProcurementInboundPlanFormState {
  expectedInboundDate: string;
  supplierId: string;
  note: string;
  items: ProcurementInboundPlanFormItem[];
  confirmationAction: "confirm" | "cancel";
}

export interface ProcurementInboundPlanFormSubmit {
  success: boolean;
  payload?: ProcurementInboundPlanFormState;
  errors?: string[];
}

export function createInitialProcurementInboundPlanFormState(): ProcurementInboundPlanFormState {
  return {
    expectedInboundDate: "",
    supplierId: "",
    note: "",
    items: [
      { itemId: "", quantity: 0 },
      { itemId: "", quantity: 0 },
      { itemId: "", quantity: 0 },
      { itemId: "", quantity: 0 },
      { itemId: "", quantity: 0 },
    ],
    confirmationAction: "confirm",
  };
}

export function validateProcurementInboundPlanForm(
  state: ProcurementInboundPlanFormState,
): ProcurementInboundPlanFormSubmit {
  const errors: string[] = [];

  if (!state.expectedInboundDate) {
    errors.push("Ngày nhập dự kiến là bắt buộc");
  }

  if (!state.supplierId.trim()) {
    errors.push("Nhà cung cấp là bắt buộc");
  }

  if (state.items.length < 5) {
    errors.push("Phải có tối thiểu 5 mặt hàng");
  }

  const hasInvalidItem = state.items.some((item) => !item.itemId.trim() || item.quantity <= 0);
  if (hasInvalidItem) {
    errors.push("Mỗi mặt hàng cần có mã và số lượng > 0");
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true, payload: state };
}
