# AGENTS.md - Warehouse System

## 🎯 Mission

Tài liệu hướng dẫn cho AI agents làm việc với warehouse system - một hệ thống quản lý kho sử dụng DDD + Hexagonal + Event-Driven Architecture.

---

## 📚 MANDATORY: Đọc /docs trước khi thực hiện

**TRƯỚC KHI THỰC HIỆN BẤT KỲ THAY ĐỔI NÀO**, bạn PHẢI đọc và hiểu các tài liệu sau:

### 1. Architecture Overview (BẮT BUỘC)
📖 `/docs/architecture/ARCHITECTURE_OVERVIEW.md`

Nội dung quan trọng:
- **Monorepo structure**: `apps/`, `packages/`, `infra/`, `docs/`
- **5-layer architecture**: presentation → application → domain → ports → infrastructure
- **Bounded contexts**: auth, procurement, inbound, inventory, outbound, transfer, qc, qr, reporting
- **Event-driven patterns**: Outbox, Idempotency, Event Consumers
- **Code examples**: Aggregates, Command Handlers, Consumers
- **C4 Diagrams**: System Context, Container, Component

### 2. Architecture Decision Records
📖 `/docs/adr/0001-monorepo-ddd-hexagonal-event-driven.md`

Hiểu:
- Tại sao chọn monorepo
- Tại sao chọn DDD + Hexagonal
- Event-driven communication giữa các bounded contexts

### 3. Event Catalog
📖 `/docs/event-catalog/README.md`

Hiểu:
- Event naming convention: `{bounded-context}.{event-name}.v{N}`
- Event structure và metadata
- Các events hiện có và consumers của chúng
- Topic naming

### 4. Project README
📖 `/README.md`

Hiểu:
- Workspace commands: `pnpm install`, `pnpm build`, `pnpm typecheck`
- Architectural rules cơ bản

---

## 🏗️ Project Structure

```
warehouse-system/
├─ apps/                          # Runtime applications
│  ├─ web/                        # Frontend (Vercel)
│  ├─ api-gateway/                # HTTP entrypoint / controllers
│  ├─ workers/                    # Background jobs + event consumers
│  └─ scheduler/                  # Cron / replay / dead-letter tools
│
├─ packages/                      # Shared packages
│  ├─ shared-kernel/              # Base types, Result, Entity, AggregateRoot...
│  ├─ contracts/                  # Event contracts + DTO contracts
│  ├─ eventing/                   # Outbox, bus, publisher, consumer, retry
│  ├─ observability/              # Tracing, logging, correlation-id
│  ├─ persistence/                # DB client, transaction helpers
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
├─ infra/                         # Infrastructure
│  ├─ docker/
│  ├─ db/
│  │  ├─ migrations/
│  │  └─ seeds/
│  └─ scripts/
│
├─ docs/                          # Documentation (PHẢI đọc)
│  ├─ architecture/
│  ├─ event-catalog/
│  └─ adr/
│
└─ turbo.json / pnpm-workspace.yaml
```

---

## 🧩 Bounded Context Structure

Mỗi module trong `packages/modules/{context}/` PHẢI tuân thủ cấu trúc 5 lớp:

```
packages/modules/{context}/
├─ presentation/                  # Controllers, Routes, DTOs
│  ├─ http/
│  └─ mappers/
│
├─ application/                   # Commands, Queries, Services
│  ├─ commands/
│  │  └─ {command-name}/
│  │     ├─ command.ts
│  │     ├─ handler.ts
│  │     └─ validator.ts
│  ├─ queries/
│  └─ services/
│
├─ domain/                        # Aggregates, Entities, Events
│  ├─ aggregates/
│  ├─ entities/
│  ├─ value-objects/
│  ├─ events/
│  └─ rules/
│
├─ ports/                         # Abstractions
│  ├─ inbound/
│  └─ outbound/
│
├─ infrastructure/                # Implementations
│  ├─ repositories/
│  ├─ cache/
│  ├─ messaging/
│  └─ projections/
│
├─ contracts/
│  ├─ api/
│  └─ events/
│
└─ index.ts
```

---

## 📋 Checklist trước khi implement

### Khi thêm feature mới:

- [ ] Đọc `/docs/architecture/ARCHITECTURE_OVERVIEW.md`
- [ ] Xác định bounded context phù hợp
- [ ] Kiểm tra existing modules cho patterns
- [ ] Tuân thủ 5-layer structure
- [ ] Nếu phát sinh event → Document trong `/docs/event-catalog/`
- [ ] Nếu có thay đổi kiến trúc → Update ADR

### Khi thêm bounded context mới:

- [ ] Tạo structure theo mẫu 5 lớp
- [ ] Copy patterns từ existing modules
- [ ] Document trong `/docs/architecture/ARCHITECTURE_OVERVIEW.md`
- [ ] Cập nhật bounded contexts table

### Khi thêm event mới:

- [ ] Define schema trong `packages/modules/{context}/contracts/events/`
- [ ] Document trong `/docs/event-catalog/README.md`
- [ ] Thêm vào Event Summary Table
- [ ] Define topic và consumers

---

## 🎯 Architectural Rules

### 1. Dependency Rules

```
❌ presentation KHÔNG gọi DB trực tiếp
❌ application KHÔNG biết chi tiết Redis/QStash/Postgres
❌ domain KHÔNG import framework (no NestJS, no Express)
✅ infrastructure phụ thuộc vào tất cả các lớp trên
```

### 2. Event Rules

```
✅ Event public LUÔN version hóa: .v1, .v2
✅ Publish event qua outbox, KHÔNG publish inline sau repo.save()
✅ Consumer LUÔN có idempotency check
✅ Projection/read model tách khỏi aggregate write model
✅ Audit và tracing đi theo correlationId/traceId xuyên suốt
```

### 3. Code Organization

```
✅ Commands: packages/modules/{context}/application/commands/{name}/
✅ Events: packages/modules/{context}/domain/events/
✅ Ports: packages/modules/{context}/ports/
✅ Repositories: packages/modules/{context}/infrastructure/repositories/
```

### 4. Naming Conventions

```
# Files
{feature}-{type}.ts                    # e.g., reserve-stock.handler.ts
{entity}.aggregate.ts                    # e.g., inventory-item.aggregate.ts
{entity}.{action}.event.ts              # e.g., stock-reserved.event.ts

# Events (Integration)
{bounded-context}.{event-name}.v{N}     # e.g., inventory.stock_reserved.v1

# Topics
{bounded-context}-events                 # e.g., inventory-events
```

---

## 🔄 Common Tasks

### Thêm một Command mới

```typescript
// 1. Tạo Command
// packages/modules/{context}/application/commands/{name}/command.ts
export interface {Name}Command {
  // ...fields
}

// 2. Tạo Handler
// packages/modules/{context}/application/commands/{name}/handler.ts
export class {Name}Handler {
  constructor(
    private readonly repo: {Context}RepositoryPort,
    private readonly outbox: OutboxWriter,
    private readonly uow: UnitOfWork,
  ) {}

  async execute(command: {Name}Command): Promise<Result<void>> {
    return this.uow.execute(async (trx) => {
      // ...implementation
      await this.repo.save(aggregate, trx);
      await this.outbox.save(aggregate.pullDomainEvents(), trx);
      return Result.ok();
    });
  }
}

// 3. Tạo Validator (nếu cần)
// packages/modules/{context}/application/commands/{name}/validator.ts
```

### Thêm một Domain Event

```typescript
// packages/modules/{context}/domain/events/{name}.event.ts
export interface {Name}Event {
  eventId: string;
  eventType: string;
  aggregateId: string;
  // ...payload
}

// Trong Aggregate
this.addDomainEvent({
  eventId: crypto.randomUUID(),
  eventType: '{context}.{event_name}.v1',
  aggregateId: this.id,
  // ...
});
```

### Thêm một Event Consumer

```typescript
// packages/eventing/consumers/{name}.consumer.ts
export class {Name}Consumer {
  constructor(
    private readonly idempotency: IdempotencyStore,
    private readonly handler: {Name}Handler,
    private readonly logger: Logger,
  ) {}

  async handle(event: DomainEvent): Promise<void> {
    const key = `${event.eventId}:{consumer-name}`;
    
    if (await this.idempotency.exists(key)) {
      this.logger.debug('Event already processed', { eventId: event.eventId });
      return;
    }

    await this.handler.handle(event);
    await this.idempotency.save(key, '{consumer-name}');
  }
}
```

---

## 🧪 Testing

### Domain Layer
```
Pure unit tests, no mocks
Test business logic directly
```

### Application Layer
```
Test với mock ports
Verify command handler logic
```

### Infrastructure Layer
```
Integration tests với real adapters
Test database queries, cache operations
```

### E2E Tests
```
Test happy path qua API
Verify event flow end-to-end
```

---

## 📖 Documentation Updates

Khi thực hiện thay đổi, CẬP NHẬT tài liệu:

| Thay đổi | File cần update |
|----------|-----------------|
| Thêm bounded context | `/docs/architecture/ARCHITECTURE_OVERVIEW.md` |
| Thêm event | `/docs/event-catalog/README.md` |
| Thay đổi kiến trúc | `/docs/adr/` (tạo ADR mới) |
| Thêm API endpoint | `/docs/architecture/api/` |
| Thay đổi DB schema | `/infra/db/migrations/` |

---

## 🆘 Need Help?

Nếu bạn không chắc chắn về một pattern hoặc decision:

1. **Kiểm tra existing code**: Xem cách các modules khác làm
2. **Đọc lại docs**: `/docs/architecture/ARCHITECTURE_OVERVIEW.md`
3. **Follow patterns**: Copy từ modules đã có (inventory, procurement)
4. **Hỏi khi cần**: Nếu không tìm thấy pattern phù hợp

---

## 📝 Quick Reference

### Bounded Contexts
- `auth` - Identity & Access Management
- `procurement` - Purchase orders
- `inbound` - Goods receipt
- `inventory` - Stock management
- `outbound` - Order fulfillment
- `transfer` - Warehouse transfers
- `qc` - Quality control
- `qr` - QR tracing
- `reporting` - Analytics

### Shared Packages
- `shared-kernel` - Base types, Result, Entity
- `contracts` - Event schemas
- `eventing` - Outbox, bus, consumers
- `persistence` - DB client
- `cache` - Redis
- `observability` - Logging, tracing

### Key Files
- `/docs/architecture/ARCHITECTURE_OVERVIEW.md` - Kiến trúc chi tiết
- `/docs/event-catalog/README.md` - Danh sách events
- `/docs/adr/` - Architecture decisions
- `/packages/shared-kernel/` - Base abstractions
- `/packages/eventing/` - Event infrastructure

---

## ⚠️ Warnings

1. **KHÔNG** import framework vào domain layer
2. **KHÔNG** gọi DB trực tiếp từ controller
3. **LUÔN** version hóa integration events
4. **LUÔN** sử dụng outbox pattern khi publish events
5. **LUÔN** implement idempotency cho consumers
6. **ĐỌC** `/docs` trước khi implement bất kỳ feature nào

---

**Last Updated**: $(date)
**Version**: 1.0
