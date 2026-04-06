# Event Catalog

Danh mục các **Integration Events** trong hệ thống warehouse.

## 📋 Naming Convention

```
{bounded-context}.{event-name}.v{N}
```

**Examples:**
- `inventory.stock_reserved.v1`
- `procurement.po_created.v1`
- `inbound.goods_received.v1`

---

## 🏗️ Event Structure

```typescript
interface IntegrationEvent<TPayload = unknown> {
  eventId: string;              // UUID v4
  eventType: string;            // e.g., "inventory.stock_reserved.v1"
  aggregateId: string;          // ID của aggregate
  aggregateType: string;        // e.g., "InventoryItem"
  correlationId: string;        // Trace ID xuyên suốt request
  causationId?: string;         // ID của event gây ra event này
  occurredAt: string;           // ISO 8601 timestamp
  version: number;              // Event schema version
  payload: TPayload;            // Event-specific data
  metadata: {
    actorId?: string;           // User/system thực hiện
    tenantId?: string;          // Multi-tenant support
    source: 'api' | 'worker' | 'system';
    traceId: string;
  };
}
```

---

## 📦 Bounded Context: Inventory

### inventory.stock_reserved.v1

**Description:** Đặt trước hàng tồn kho

**Payload:**
```typescript
{
  inventoryItemId: string;      // ID của item
  sku: string;                  // Mã sản phẩm
  quantity: number;             // Số lượng đặt trước
  availableBefore: number;      // Số lượng trước khi đặt
  availableAfter: number;       // Số lượng sau khi đặt
}
```

**Consumers:**
- `reporting.inventory.projector`
- `cache.inventory.sync`

**Topic:** `inventory-events`

---

### inventory.stock_increased.v1

**Description:** Tăng số lượng tồn kho

**Payload:**
```typescript
{
  inventoryItemId: string;
  sku: string;
  quantity: number;             // Số lượng tăng
  reason: string;                 // Lý do (nhập kho, điều chỉnh...)
}
```

**Consumers:**
- `reporting.inventory.projector`
- `cache.inventory.sync`

**Topic:** `inventory-events`

---

### inventory.stock_released.v1

**Description:** Giải phóng hàng đã đặt trước

**Payload:**
```typescript
{
  inventoryItemId: string;
  sku: string;
  quantity: number;
  reason: 'cancelled' | 'expired' | 'manual';
}
```

**Consumers:**
- `reporting.inventory.projector`
- `cache.inventory.sync`

**Topic:** `inventory-events`

---

### inventory.stock_adjusted.v1

**Description:** Điều chỉnh số lượng tồn kho

**Payload:**
```typescript
{
  inventoryItemId: string;
  sku: string;
  adjustment: number;             // Số lượng điều chỉnh (có thể âm)
  reason: string;
  previousQuantity: number;
  newQuantity: number;
}
```

**Consumers:**
- `reporting.inventory.projector`
- `audit.inventory.logger`

**Topic:** `inventory-events`

---

## 📦 Bounded Context: Procurement

### procurement.po_created.v1

**Description:** Tạo purchase order mới

**Payload:**
```typescript
{
  purchaseOrderId: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  items: Array<{
    itemId: string;
    sku: string;
    quantity: number;
    unitPrice: number;
  }>;
  totalAmount: number;
  expectedDeliveryDate: string;
}
```

**Consumers:**
- `reporting.procurement.projector`
- `notification.procurement.email`

**Topic:** `procurement-events`

---

### procurement.po_approved.v1

**Description:** Purchase order được phê duyệt

**Payload:**
```typescript
{
  purchaseOrderId: string;
  poNumber: string;
  approvedBy: string;
  approvedAt: string;
}
```

**Consumers:**
- `reporting.procurement.projector`
- `inbound.planning.scheduler`

**Topic:** `procurement-events`

---

### procurement.po_cancelled.v1

**Description:** Purchase order bị hủy

**Payload:**
```typescript
{
  purchaseOrderId: string;
  poNumber: string;
  cancelledBy: string;
  reason: string;
}
```

**Consumers:**
- `reporting.procurement.projector`
- `inbound.planning.canceller`

**Topic:** `procurement-events`

---

## 📦 Bounded Context: Inbound

### inbound.goods_received.v1

**Description:** Hàng được nhận vào kho

**Payload:**
```typescript
{
  goodsReceiptId: string;
  receiptNumber: string;
  purchaseOrderId?: string;
  items: Array<{
    itemId: string;
    sku: string;
    receivedQuantity: number;
    acceptedQuantity: number;
    rejectedQuantity: number;
  }>;
  receivedAt: string;
  receivedBy: string;
}
```

**Consumers:**
- `inventory.stock.increaser`         // Tăng tồn kho
- `reporting.inbound.projector`
- `qr.tags.generator`

**Topic:** `inbound-events`

---

### inbound.receipt_confirmed.v1

**Description:** Phiếu nhập kho được xác nhận

**Payload:**
```typescript
{
  goodsReceiptId: string;
  confirmedBy: string;
  confirmedAt: string;
  items: Array<{
    itemId: string;
    finalQuantity: number;
    binLocation: string;
  }>;
}
```

**Consumers:**
- `inventory.bin-location.updater`
- `reporting.inbound.projector`

**Topic:** `inbound-events`

---

## 📦 Bounded Context: Outbound

### outbound.order_created.v1

**Description:** Tạo outbound order mới

**Payload:**
```typescript
{
  outboundOrderId: string;
  orderNumber: string;
  customerId: string;
  items: Array<{
    itemId: string;
    sku: string;
    quantity: number;
  }>;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  requiredShipDate: string;
}
```

**Consumers:**
- `inventory.reservation.manager`      // Đặt trước hàng
- `reporting.outbound.projector`

**Topic:** `outbound-events`

---

### outbound.items_picked.v1

**Description:** Hàng được pick từ vị trí

**Payload:**
```typescript
{
  outboundOrderId: string;
  pickingBatchId: string;
  items: Array<{
    itemId: string;
    sku: string;
    pickedQuantity: number;
    binLocation: string;
  }>;
  pickedBy: string;
  pickedAt: string;
}
```

**Consumers:**
- `inventory.stock.releaser`
- `outbound.packing.queue`
- `qr.trace.logger`

**Topic:** `outbound-events`

---

### outbound.order_shipped.v1

**Description:** Đơn hàng được giao

**Payload:**
```typescript
{
  outboundOrderId: string;
  trackingNumber: string;
  carrier: string;
  shippedAt: string;
}
```

**Consumers:**
- `reporting.outbound.projector`
- `notification.customer.email`

**Topic:** `outbound-events`

---

## 📦 Bounded Context: Transfer

### transfer.created.v1

**Description:** Tạo transfer order

**Payload:**
```typescript
{
  transferOrderId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  items: Array<{
    itemId: string;
    sku: string;
    quantity: number;
  }>;
}
```

**Consumers:**
- `inventory.transfer.reserver`
- `reporting.transfer.projector`

**Topic:** `transfer-events`

---

### transfer.completed.v1

**Description**: Transfer order hoàn thành

**Payload:**
```typescript
{
  transferOrderId: string;
  completedAt: string;
  items: Array<{
    itemId: string;
    transferredQuantity: number;
  }>;
}
```

**Consumers:**
- `inventory.stock.adjust`           // Giảm kho nguồn, tăng kho đích
- `reporting.transfer.projector`

**Topic:** `transfer-events`

---

## 📦 Bounded Context: QC (Quality Control)

### qc.check_created.v1

**Description:** Tạo quality check

**Payload:**
```typescript
{
  qualityCheckId: string;
  referenceType: 'inbound' | 'outbound' | 'inventory';
  referenceId: string;
  items: Array<{
    itemId: string;
    sku: string;
    quantity: number;
  }>;
  checkType: 'visual' | 'measurement' | 'functional';
}
```

**Consumers:**
- `reporting.qc.projector`

**Topic:** `qc-events`

---

### qc.quality_approved.v1

**Description:** Quality check được duyệt

**Payload:**
```typescript
{
  qualityCheckId: string;
  approvedBy: string;
  approvedAt: string;
  notes?: string;
}
```

**Consumers:**
- `inbound.receipt.confirmer`          // Nếu là inbound check
- `reporting.qc.projector`

**Topic:** `qc-events`

---

### qc.quality_rejected.v1

**Description:** Quality check bị từ chối

**Payload:**
```typescript
{
  qualityCheckId: string;
  rejectedBy: string;
  rejectedAt: string;
  reason: string;
  action: 'return' | 'dispose' | 'quarantine';
}
```

**Consumers:**
- `inventory.quarantine.manager`
- `reporting.qc.projector`

**Topic:** `qc-events`

---

## 📦 Bounded Context: QR

### qr.tag_generated.v1

**Description:** QR tag được tạo

**Payload:**
```typescript
{
  qrTagId: string;
  qrCode: string;
  referenceType: 'product' | 'pallet' | 'location' | 'order';
  referenceId: string;
  metadata: Record<string, unknown>;
}
```

**Consumers:**
- `reporting.qr.projector`
- `label.printer.queue`

**Topic:** `qr-events`

---

### qr.tag_scanned.v1

**Description:** QR tag được quét

**Payload:**
```typescript
{
  qrTagId: string;
  qrCode: string;
  scannedBy: string;
  scannedAt: string;
  location: string;
  action: 'inbound' | 'outbound' | 'transfer' | 'audit';
}
```

**Consumers:**
- `qr.trace.logger`
- `audit.scan.logger`

**Topic:** `qr-events`

---

## 📊 Event Summary Table

| Bounded Context | Event | Topic | Consumers |
|----------------|-------|-------|-----------|
| Inventory | stock_reserved.v1 | inventory-events | reporting, cache |
| Inventory | stock_increased.v1 | inventory-events | reporting, cache |
| Inventory | stock_released.v1 | inventory-events | reporting, cache |
| Inventory | stock_adjusted.v1 | inventory-events | reporting, audit |
| Procurement | po_created.v1 | procurement-events | reporting, notification |
| Procurement | po_approved.v1 | procurement-events | reporting, inbound |
| Procurement | po_cancelled.v1 | procurement-events | reporting, inbound |
| Inbound | goods_received.v1 | inbound-events | inventory, reporting, qr |
| Inbound | receipt_confirmed.v1 | inbound-events | inventory, reporting |
| Outbound | order_created.v1 | outbound-events | inventory, reporting |
| Outbound | items_picked.v1 | outbound-events | inventory, packing, qr |
| Outbound | order_shipped.v1 | outbound-events | reporting, notification |
| Transfer | created.v1 | transfer-events | inventory, reporting |
| Transfer | completed.v1 | transfer-events | inventory, reporting |
| QC | check_created.v1 | qc-events | reporting |
| QC | quality_approved.v1 | qc-events | inbound, reporting |
| QC | quality_rejected.v1 | qc-events | inventory, reporting |
| QR | tag_generated.v1 | qr-events | reporting, printer |
| QR | tag_scanned.v1 | qr-events | trace, audit |

---

## 🔄 Event Versioning

Khi cần thay đổi event schema:

1. **Backward Compatible**: Thêm optional fields → Keep v1
2. **Breaking Change**: Tạo v2, support cả v1 và v2 trong consumer

**Example:**
```
inventory.stock_reserved.v1  →  inventory.stock_reserved.v2
```

---

## 📝 Adding New Events

Khi thêm event mới:

1. Define schema trong `packages/modules/{context}/contracts/events/`
2. Document trong file này
3. Update consumer list
4. Add idempotency key format

**Template:**
```typescript
// packages/modules/{context}/contracts/events/{event-name}.event.ts

export interface {EventName}Event {
  // ...payload definition
}

export const {EVENT_NAME}_V1 = '{bounded-context}.{event-name}.v1';
```

---

## 🔗 References

- [Architecture Overview](../architecture/ARCHITECTURE_OVERVIEW.md)
- [Eventing Package](../../packages/eventing/)
- [Consumer Implementation Patterns](../architecture/ARCHITECTURE_OVERVIEW.md#event-consumers)
