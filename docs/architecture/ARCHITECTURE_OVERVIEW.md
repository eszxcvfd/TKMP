# Warehouse System Architecture

## Tổng quan kiến trúc

Hệ thống warehouse sử dụng **DDD (Domain-Driven Design) + Hexagonal Architecture + Event-Driven Architecture** để đảm bảo scalability, maintainability, và separation of concerns.

### Các thành phần chính

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            LAYER ARCHITECTURE                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │                           Presentation Layer                          │ │
│  │     (Controllers, Routes, DTOs, Mappers)                              │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                    │                                      │
│                                    ▼                                      │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │                          Application Layer                            │ │
│  │     (Commands, Queries, Services, Policies)                           │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                    │                                      │
│                                    ▼                                      │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │                             Domain Layer                              │ │
│  │     (Aggregates, Entities, Value Objects, Events, Rules)              │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                    │                                      │
│                                    ▼                                      │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │                              Ports Layer                              │ │
│  │     (Inbound Ports, Outbound Ports - Abstractions)                    │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                    │                                      │
│                                    ▼                                      │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │                         Infrastructure Layer                          │ │
│  │     (Repositories, Cache Adapters, Messaging, Projections)            │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 1. Monorepo Structure

```
warehouse-system/
├─ apps/
│  ├─ web/                        # Frontend (Vercel)
│  ├─ api-gateway/                # HTTP entrypoint / controllers
│  ├─ workers/                    # Background jobs + event consumers
│  └─ scheduler/                  # Cron / replay / dead-letter tools
│
├─ packages/
│  ├─ shared-kernel/              # Base types, Result, Entity, AggregateRoot...
│  ├─ contracts/                  # Event contracts + DTO contracts
│  ├─ eventing/                   # Outbox, bus, publisher, consumer, retry, idempotency
│  ├─ observability/              # Tracing, logging, correlation-id
│  ├─ persistence/                # DB client, transaction helpers, migrations
│  ├─ cache/                      # Redis cache adapter
│  ├─ media/                      # Cloudinary adapter
│  └─ modules/                    # Bounded contexts
│     ├─ auth/
│     ├─ procurement/
│     ├─ inbound/
│     ├─ inventory/
│     ├─ outbound/
│     ├─ transfer/
│     ├─ qc/
│     ├─ qr/
│     └─ reporting/
│
├─ infra/
│  ├─ docker/
│  ├─ db/
│  │  ├─ migrations/
│  │  └─ seeds/
│  └─ scripts/
│
├─ docs/
│  ├─ architecture/
│  ├─ event-catalog/
│  └─ adr/
│
└─ package.json / turbo.json / pnpm-workspace.yaml
```

---

## 2. Bounded Context Structure (Chuẩn cho mỗi module)

Mỗi bounded context tuân thủ cấu trúc 5 lớp:

```
packages/modules/<bounded-context>/
├─ presentation/
│  ├─ http/
│  │  ├─ <context>.controller.ts
│  │  ├─ <context>.routes.ts
│  │  └─ dto/
│  └─ mappers/
│
├─ application/
│  ├─ commands/
│  │  └─ <command-name>/
│  │     ├─ command.ts
│  │     ├─ handler.ts
│  │     └─ validator.ts
│  ├─ queries/
│  │  └─ <query-name>/
│  ├─ services/
│  │  └─ <context>.service.ts
│  └─ policies/
│
├─ domain/
│  ├─ aggregates/
│  │  └─ <aggregate>.aggregate.ts
│  ├─ entities/
│  │  └─ <entity>.entity.ts
│  ├─ value-objects/
│  │  └─ <vo>.vo.ts
│  ├─ events/
│  │  └─ <event>.event.ts
│  ├─ repositories/
│  │  └─ <context>.repository.ts      # Port ở mức domain/application
│  └─ rules/
│
├─ ports/
│  ├─ inbound/
│  │  └─ <context>-command.port.ts
│  └─ outbound/
│     ├─ <context>-repository.port.ts
│     ├─ cache.port.ts
│     ├─ event-bus.port.ts
│     └─ audit-log.port.ts
│
├─ infrastructure/
│  ├─ repositories/
│  │  └─ postgres-<context>.repository.ts
│  ├─ cache/
│  │  └─ redis-<context>.cache.ts
│  ├─ messaging/
│  │  ├─ <context>.publisher.ts
│  │  └─ <context>.consumer.ts
│  ├─ projections/
│  │  └─ <context>-read-model.projector.ts
│  └─ mappers/
│
├─ contracts/
│  ├─ api/
│  └─ events/
│
└─ index.ts
```

---

## 3. Bounded Contexts

### 3.1. Identity & Access (Auth)

```
packages/modules/auth/
├─ presentation/
│  ├─ http/
│  │  ├─ auth.controller.ts
│  │  ├─ auth.routes.ts
│  │  └─ dto/
│  └─ mappers/
├─ application/
│  ├─ commands/
│  │  ├─ authenticate/
│  │  ├─ authorize/
│  │  └─ reset-password/
│  ├─ queries/
│  └─ services/
├─ domain/
│  ├─ aggregates/
│  │  └─ user.aggregate.ts
│  ├─ entities/
│  │  ├─ role.entity.ts
│  │  └─ session.entity.ts
│  ├─ value-objects/
│  │  ├─ email.vo.ts
│  │  └─ password.vo.ts
│  └─ events/
│     ├─ user-registered.event.ts
│     ├─ user-authenticated.event.ts
│     └─ password-changed.event.ts
```

### 3.2. Procurement

```
packages/modules/procurement/
├─ application/
│  ├─ commands/
│  │  ├─ create-po/
│  │  ├─ approve-po/
│  │  └─ cancel-po/
├─ domain/
│  ├─ aggregates/
│  │  └─ purchase-order.aggregate.ts
│  ├─ entities/
│  │  ├─ purchase-order-item.entity.ts
│  │  ├─ approval-step.entity.ts
│  │  └─ supplier.entity.ts
│  └─ events/
│     ├─ po-created.event.ts
│     ├─ po-approved.event.ts
│     └─ po-cancelled.event.ts
```

### 3.3. Inbound

```
packages/modules/inbound/
├─ application/
│  ├─ commands/
│  │  ├─ create-goods-receipt/
│  │  ├─ confirm-receipt/
│  │  └─ complete-inbound/
├─ domain/
│  ├─ aggregates/
│  │  └─ goods-receipt.aggregate.ts
│  ├─ entities/
│  │  ├─ receipt-item.entity.ts
│  │  └─ pallet.entity.ts
│  └─ events/
│     ├─ goods-receipt-created.event.ts
│     ├─ receipt-confirmed.event.ts
│     └─ inbound-completed.event.ts
```

### 3.4. Inventory

```
packages/modules/inventory/
├─ application/
│  ├─ commands/
│  │  ├─ increase-stock/
│  │  ├─ reserve-stock/
│  │  ├─ release-stock/
│  │  └─ adjust-stock/
│  ├─ queries/
│  │  ├─ get-stock/
│  │  └─ get-ledger/
├─ domain/
│  ├─ aggregates/
│  │  └─ inventory-item.aggregate.ts
│  ├─ entities/
│  │  └─ stock-ledger-entry.entity.ts
│  ├─ value-objects/
│  │  ├─ bin-location.vo.ts
│  │  └─ quantity.vo.ts
│  └─ events/
│     ├─ stock-increased.event.ts
│     ├─ stock-reserved.event.ts
│     ├─ stock-released.event.ts
│     └─ stock-adjusted.event.ts
```

### 3.5. Outbound

```
packages/modules/outbound/
├─ application/
│  ├─ commands/
│  │  ├─ create-outbound-order/
│  │  ├─ pick-items/
│  │  ├─ pack-items/
│  │  └─ ship-order/
├─ domain/
│  ├─ aggregates/
│  │  └─ outbound-order.aggregate.ts
│  └─ events/
│     ├─ outbound-order-created.event.ts
│     ├─ items-picked.event.ts
│     ├─ items-packed.event.ts
│     └─ order-shipped.event.ts
```

### 3.6. Transfer

```
packages/modules/transfer/
├─ application/
│  ├─ commands/
│  │  ├─ create-transfer-order/
│  │  ├─ confirm-transfer/
│  │  └─ complete-transfer/
├─ domain/
│  ├─ aggregates/
│  │  └─ transfer-order.aggregate.ts
│  └─ events/
│     ├─ transfer-created.event.ts
│     ├─ transfer-confirmed.event.ts
│     └─ transfer-completed.event.ts
```

### 3.7. Quality Control (QC)

```
packages/modules/qc/
├─ application/
│  ├─ commands/
│  │  ├─ create-quality-check/
│  │  ├─ approve-quality/
│  │  └─ reject-quality/
├─ domain/
│  ├─ aggregates/
│  │  └─ quality-check.aggregate.ts
│  └─ events/
│     ├─ quality-check-created.event.ts
│     ├─ quality-approved.event.ts
│     └─ quality-rejected.event.ts
```

### 3.8. QR

```
packages/modules/qr/
├─ application/
│  ├─ commands/
│  │  ├─ generate-qr/
│  │  ├─ scan-qr/
│  │  └─ validate-qr/
├─ domain/
│  ├─ entities/
│  │  └─ qr-tag.entity.ts
│  └─ events/
│     ├─ qr-generated.event.ts
│     ├─ qr-scanned.event.ts
│     └─ qr-validated.event.ts
```

### 3.9. Reporting

```
packages/modules/reporting/
├─ application/
│  ├─ queries/
│  │  ├─ generate-inventory-report/
│  │  └─ generate-transaction-report/
├─ domain/
│  ├─ entities/
│  │  └─ report.entity.ts
│  └─ events/
│     └─ report-generated.event.ts
```

---

## 4. Eventing Package

```
packages/eventing/
├─ core/
│  ├─ domain-event.ts
│  ├─ integration-event.ts
│  ├─ event-metadata.ts
│  ├─ event-publisher.ts
│  ├─ event-consumer.ts
│  ├─ event-handler.ts
│  ├─ outbox-message.ts
│  ├─ subscription.ts
│  └─ idempotency-record.ts
│
├─ outbox/
│  ├─ outbox.repository.ts
│  ├─ outbox-writer.ts
│  ├─ outbox-relay.worker.ts
│  └─ outbox-status.ts
│
├─ inbox/
│  ├─ inbox.repository.ts
│  └─ deduplication.service.ts
│
├─ qstash/
│  ├─ qstash-bus.adapter.ts
│  ├─ qstash-topic-resolver.ts
│  └─ qstash-signature.ts
│
├─ retry/
│  ├─ retry-policy.ts
│  ├─ dead-letter.handler.ts
│  └─ backoff.ts
│
├─ serialization/
│  ├─ event-serializer.ts
│  └─ schema-registry.ts
│
└─ index.ts
```

---

## 5. Event Envelope Standard

```typescript
export interface DomainEvent<TPayload = unknown> {
  eventId: string;
  eventType: string;         // Format: bounded-context.event_name.vN
  aggregateId: string;
  aggregateType: string;     // e.g., InventoryItem
  correlationId: string;
  causationId?: string;
  occurredAt: string;
  version: number;
  payload: TPayload;
  metadata: {
    actorId?: string;
    tenantId?: string;
    source: 'api' | 'worker' | 'system';
    traceId: string;
  };
}
```

### Quy tắc đặt tên Event

| Loại Event | Format | Ví dụ |
|------------|--------|-------|
| Domain Event (nội bộ) | PascalCase | `StockReserved`, `PurchaseOrderCreated` |
| Integration Event (public) | snake_case with version | `inventory.stock_reserved.v1` |
| Topic | kebab-case | `inventory-events` |
| Consumer Group | dot notation | `reporting.inventory.projector` |

---

## 6. Request Flow với Event-Driven

### 6.1. Command Flow (Synchronous)

```
InventoryController
  ↓
ReserveStockHandler (Command Handler)
  ↓
InventoryService
  ↓
InventoryItem.reserve(quantity, correlationId)  [Aggregate method]
  ↓
collect domain events
  ↓
save aggregate + outbox in same DB transaction
  ↓
return 202/200
```

### 6.2. Outbox Relay Flow (Asynchronous)

```
OutboxRelayWorker (Cron job)
  ↓
read pending outbox rows (batch size: 100)
  ↓
for each message:
  ├── publish to QStash/topic
  └── mark as published
```

### 6.3. Consumer Flow (Asynchronous)

```
InventoryProjectionConsumer
  ↓
check idempotency key
  ↓
if not processed:
  ├── update read model / cache / report projection
  ├── write audit log
  └── ack message
```

---

## 7. Database Schema cho Event-Driven

### 7.1. outbox_messages

```sql
CREATE TABLE outbox_messages (
  id UUID PRIMARY KEY,
  aggregate_id UUID NOT NULL,
  aggregate_type TEXT NOT NULL,
  event_type TEXT NOT NULL,              -- e.g., 'inventory.stock_reserved.v1'
  topic TEXT NOT NULL,                   -- e.g., 'inventory-events'
  payload JSONB NOT NULL,
  correlation_id UUID NOT NULL,
  causation_id UUID NULL,
  status TEXT NOT NULL,                  -- pending | published | failed
  retry_count INT NOT NULL DEFAULT 0,
  occurred_at TIMESTAMPTZ NOT NULL,
  published_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_status CHECK (status IN ('pending', 'published', 'failed'))
);

CREATE INDEX idx_outbox_status ON outbox_messages(status);
CREATE INDEX idx_outbox_status_created ON outbox_messages(status, created_at);
```

### 7.2. inbox_messages

```sql
CREATE TABLE inbox_messages (
  id UUID PRIMARY KEY,
  message_id TEXT NOT NULL UNIQUE,       -- Original event ID from publisher
  topic TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inbox_processed ON inbox_messages(processed_at);
```

### 7.3. idempotency_records

```sql
CREATE TABLE idempotency_records (
  idempotency_key TEXT PRIMARY KEY,
  consumer_name TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_idempotency_consumer ON idempotency_records(consumer_name);
```

---

## 8. Code Examples

### 8.1. Aggregate Root

```typescript
export class InventoryItem extends AggregateRoot {
  private id: string;
  private sku: string;
  private availableQty: number;
  private reservedQty: number;
  private version: number;

  constructor(props: InventoryItemProps) {
    super();
    this.id = props.id;
    this.sku = props.sku;
    this.availableQty = props.availableQty;
    this.reservedQty = props.reservedQty;
    this.version = props.version;
  }

  reserve(quantity: number, correlationId: string): void {
    if (this.availableQty < quantity) {
      throw new DomainError('INSUFFICIENT_STOCK', 'Not enough stock available');
    }

    this.availableQty -= quantity;
    this.reservedQty += quantity;

    this.addDomainEvent({
      eventId: crypto.randomUUID(),
      eventType: 'inventory.stock_reserved.v1',
      aggregateId: this.id,
      aggregateType: 'InventoryItem',
      correlationId,
      occurredAt: new Date().toISOString(),
      version: this.version + 1,
      payload: {
        inventoryItemId: this.id,
        sku: this.sku,
        quantity,
        availableBefore: this.availableQty + quantity,
        availableAfter: this.availableQty,
      },
      metadata: {
        source: 'api',
        traceId: correlationId,
      },
    });
  }

  increaseStock(quantity: number, reason: string, correlationId: string): void {
    this.availableQty += quantity;

    this.addDomainEvent({
      eventId: crypto.randomUUID(),
      eventType: 'inventory.stock_increased.v1',
      aggregateId: this.id,
      aggregateType: 'InventoryItem',
      correlationId,
      occurredAt: new Date().toISOString(),
      version: this.version + 1,
      payload: {
        inventoryItemId: this.id,
        sku: this.sku,
        quantity,
        reason,
      },
      metadata: {
        source: 'api',
        traceId: correlationId,
      },
    });
  }
}
```

### 8.2. Command Handler

```typescript
export class ReserveStockHandler {
  constructor(
    private readonly repo: InventoryRepositoryPort,
    private readonly outbox: OutboxWriter,
    private readonly uow: UnitOfWork,
  ) {}

  async execute(command: ReserveStockCommand): Promise<Result<void>> {
    return this.uow.execute(async (trx) => {
      const item = await this.repo.findById(command.inventoryItemId, trx);
      
      if (!item) {
        return Result.fail(new DomainError('ITEM_NOT_FOUND'));
      }

      item.reserve(command.quantity, command.correlationId);

      await this.repo.save(item, trx);
      await this.outbox.save(item.pullDomainEvents(), trx);

      return Result.ok();
    });
  }
}
```

### 8.3. Outbox Relay Worker

```typescript
export class OutboxRelayWorker {
  constructor(
    private readonly outboxRepo: OutboxRepository,
    private readonly bus: EventBusPort,
    private readonly retryPolicy: RetryPolicy,
  ) {}

  async run(batchSize: number = 100): Promise<void> {
    const messages = await this.outboxRepo.findPending(batchSize);

    for (const message of messages) {
      try {
        await this.bus.publish(message.topic, {
          eventId: message.id,
          eventType: message.eventType,
          aggregateId: message.aggregateId,
          payload: message.payload,
          correlationId: message.correlationId,
          occurredAt: message.occurredAt,
        });
        
        await this.outboxRepo.markPublished(message.id);
      } catch (error) {
        await this.handlePublishError(message, error);
      }
    }
  }

  private async handlePublishError(
    message: OutboxMessage, 
    error: Error
  ): Promise<void> {
    if (message.retryCount >= this.retryPolicy.maxRetries) {
      await this.outboxRepo.markFailed(message.id, error.message);
      // Log to dead-letter queue
    } else {
      await this.outboxRepo.incrementRetry(message.id);
    }
  }
}
```

### 8.4. Event Consumer với Idempotency

```typescript
export class InventoryProjectionConsumer {
  constructor(
    private readonly idempotency: IdempotencyStore,
    private readonly projector: InventoryReadModelProjector,
    private readonly logger: Logger,
  ) {}

  async handle(event: DomainEvent): Promise<void> {
    const consumerName = 'inventory-projection';
    const key = `${event.eventId}:${consumerName}`;

    if (await this.idempotency.exists(key)) {
      this.logger.debug('Event already processed', { eventId: event.eventId });
      return;
    }

    try {
      await this.projector.project(event);
      await this.idempotency.save(key, consumerName);
    } catch (error) {
      this.logger.error('Failed to project event', { eventId: event.eventId, error });
      throw error; // Will trigger retry
    }
  }
}
```

---

## 9. Shared Kernel (packages/shared-kernel)

Chỉ chứa các thứ **thật sự generic**:

```
packages/shared-kernel/
├─ core/
│  ├─ entity.ts                    # Base Entity class
│  ├─ aggregate-root.ts            # Base AggregateRoot class
│  ├─ value-object.ts              # Base ValueObject class
│  ├─ domain-event.ts              # Base DomainEvent interface
│  ├─ domain-error.ts              # Base DomainError class
│  └─ result.ts                    # Result/Either pattern
│
├─ types/
│  ├─ pagination.ts
│  ├─ currency.ts
│  └─ timezone.ts
│
└─ utils/
   ├─ clock.ts                     # Clock abstraction for testing
   ├─ uuid.ts
   └─ validation.ts
```

**Không đưa business logic của modules vào shared-kernel!**

---

## 10. Architectural Rules

### 10.1. Dependency Rules

```
1. presentation không gọi DB trực tiếp
2. application không biết chi tiết Redis/QStash/Postgres
3. domain không import framework (no NestJS, no Express)
4. infrastructure phụ thuộc vào tất cả các lớp trên
```

### 10.2. Event Rules

```
1. Event public luôn version hóa: .v1, .v2
2. Publish event qua outbox, không publish inline sau repo.save()
3. Consumer luôn có idempotency check
4. Projection/read model tách khỏi aggregate write model
5. Audit và tracing đi theo correlationId/traceId xuyên suốt
```

### 10.3. Testing Rules

```
1. Domain layer: pure unit tests, no mocks
2. Application layer: test với mock ports
3. Infrastructure layer: integration tests với real adapters
4. E2E tests: test happy path qua API
```

---

## 11. Deployment Structure

```
apps/
├─ api-gateway/              # HTTP API
│  ├─ src/
│  │  ├─ controllers/
│  │  │  ├─ auth.controller.ts
│  │  │  ├─ procurement.controller.ts
│  │  │  ├─ inbound.controller.ts
│  │  │  ├─ inventory.controller.ts
│  │  │  ├─ outbound.controller.ts
│  │  │  ├─ transfer.controller.ts
│  │  │  ├─ qc.controller.ts
│  │  │  ├─ reporting.controller.ts
│  │  │  └─ qr.controller.ts
│  │  └─ main.ts
│  └─ Dockerfile
│
└─ workers/                  # Background workers
   ├─ src/
   │  ├─ workers/
   │  │  └─ outbox-relay.worker.ts
   │  └─ consumers/
   │     ├─ inventory-projection.consumer.ts
   │     ├─ reporting.consumer.ts
   │     ├─ qr-trace.consumer.ts
   │     └─ audit.consumer.ts
   └─ Dockerfile
```

**Vậy:**
- **API Gateway**: Chỉ nhận HTTP, validate, gọi application service
- **Workers**: Chỉ lo publish/consume/retry/projection
- **Modules**: Business code dùng chung cho cả API và worker

---

## 12. Diagrams

### 12.1. System Context (C4 Level 1)

```mermaid
C4Context
    title System Context Diagram - Warehouse System
    
    Person(warehouse_user, "Warehouse User", "Nhân viên kho")
    Person(manager, "Manager", "Quản lý kho")
    Person(supplier, "Supplier", "Nhà cung cấp")
    
    System_Boundary(ws, "Warehouse System") {
        System(ws_system, "Warehouse Platform", "Hệ thống quản lý kho")
    }
    
    System_Ext(qr_scanner, "QR Scanner", "Thiết bị quét QR")
    System_Ext(reporting, "BI Tools", "Báo cáo & phân tích")
    
    Rel(warehouse_user, ws_system, "Sử dụng")
    Rel(manager, ws_system, "Quản lý & báo cáo")
    Rel(supplier, ws_system, "Cung cấp hàng hóa")
    Rel(qr_scanner, ws_system, "Quét & truy vết")
    Rel(ws_system, reporting, "Xuất dữ liệu")
```

### 12.2. Container Diagram (C4 Level 2)

```mermaid
C4Container
    title Container Diagram - Warehouse System
    
    Person(user, "User", "Người dùng hệ thống")
    
    Container_Boundary(ws, "Warehouse System") {
        Container(web, "Web App", "Next.js/React", "Giao diện người dùng")
        Container(api, "API Gateway", "NestJS", "HTTP API & controllers")
        Container(workers, "Workers", "Node.js", "Event consumers & background jobs")
        
        ContainerDb(postgres, "PostgreSQL", "Database", "Dữ liệu chính + Outbox")
        ContainerDb(redis, "Redis", "Cache", "Cache & session")
        ContainerDb(qstash, "QStash", "Message Queue", "Event messaging")
    }
    
    Rel(user, web, "Sử dụng", "HTTPS")
    Rel(web, api, "Gọi API", "REST/HTTPS")
    Rel(api, postgres, "Đọc/Ghi", "SQL")
    Rel(api, redis, "Cache", "Redis Protocol")
    Rel(api, qstash, "Publish events", "HTTP")
    Rel(workers, qstash, "Consume events", "HTTP")
    Rel(workers, postgres, "Cập nhật projections")
```

### 12.3. Component Diagram cho một Bounded Context

```mermaid
C4Component
    title Component Diagram - Inventory Module
    
    Container_Boundary(inventory, "Inventory Module") {
        Component(controller, "InventoryController", "NestJS", "HTTP endpoints")
        Component(handler, "Command Handlers", "TypeScript", "Xử lý commands")
        Component(service, "InventoryService", "TypeScript", "Business logic")
        Component(aggregate, "InventoryItem", "TypeScript", "Aggregate root")
        Component(repo, "InventoryRepository", "Port", "Repository abstraction")
        Component(adapter, "PostgresInventoryRepo", "TypeScript", "DB adapter")
        Component(outbox, "OutboxWriter", "Port", "Event outbox")
    }
    
    ContainerDb(db, "PostgreSQL", "Database")
    
    Rel(controller, handler, "Gọi")
    Rel(handler, service, "Gọi")
    Rel(service, aggregate, "Sử dụng")
    Rel(aggregate, repo, "Lưu qua")
    Rel(repo, adapter, "Triển khai bởi")
    Rel(adapter, db, "Truy vấn")
    Rel(service, outbox, "Ghi events")
```

---

## 13. References

- [ADR 0001: Monorepo with DDD + Hexagonal + Event-Driven Boundaries](../adr/0001-monorepo-ddd-hexagonal-event-driven.md)
- [Event Catalog](../event-catalog/README.md)
- [API Documentation](./api/)
- [Deployment Guide](../../infra/docker/)

---

## 14. Glossary

| Thuật ngữ | Định nghĩa |
|-----------|------------|
| **Aggregate** | Cluster of domain objects that can be treated as a single unit |
| **Bounded Context** | Explicit boundary within which a domain model exists |
| **Command** | Intent to change system state |
| **Domain Event** | Something that happened in the domain |
| **Hexagonal Architecture** | Ports and Adapters architecture |
| **Outbox Pattern** | Write events to DB first, then publish asynchronously |
| **Port** | Interface defining capabilities |
| **Projection** | Read model optimized for queries |
| **Query** | Request for data without side effects |
| **Repository** | Abstract collection of aggregates |
| **Value Object** | Immutable object defined by its attributes |
