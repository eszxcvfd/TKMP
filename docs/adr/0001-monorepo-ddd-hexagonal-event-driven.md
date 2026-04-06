# ADR 0001: Monorepo with DDD + Hexagonal + Event-Driven Boundaries

## Status

**Accepted**

## Context

Hệ thống warehouse cần hỗ trợ:
- Multiple bounded contexts (9 domains: Auth, Procurement, Inbound, Inventory, Outbound, Transfer, QC, QR, Reporting)
- Event-driven communication giữa các contexts
- Separate runtime cho API và background workers
- Projections, QR tracing, và audit consumers
- Scalability và maintainability theo thời gian

## Decision

Sử dụng **TypeScript monorepo** với kiến trúc **DDD + Hexagonal + Event-Driven**.

### Monorepo Structure

```
warehouse-system/
├─ apps/                          # Runtime applications
│  ├─ web/                        # Frontend
│  ├─ api-gateway/                # HTTP API
│  ├─ workers/                    # Background jobs & consumers
│  └─ scheduler/                  # Cron & tools
│
├─ packages/                      # Shared packages
│  ├─ shared-kernel/              # Base types & patterns
│  ├─ contracts/                  # Event & DTO contracts
│  ├─ eventing/                   # Outbox, bus, retry
│  ├─ observability/              # Tracing & logging
│  ├─ persistence/                # DB client
│  ├─ cache/                      # Redis adapters
│  ├─ media/                      # Cloudinary adapters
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
└─ docs/                          # Documentation
   ├─ architecture/
   ├─ event-catalog/
   └─ adr/
```

### Kiến trúc từng Bounded Context (5 layers)

```
presentation/       # Controllers, Routes, DTOs
application/      # Commands, Queries, Services
domain/           # Aggregates, Entities, Events
ports/            # Inbound & Outbound abstractions
infrastructure/    # Adapters (DB, Cache, Messaging)
```

### Event-Driven Architecture

**Các thành phần chính:**
- **Domain Events**: Events nội bộ trong bounded context
- **Integration Events**: Events public cho các contexts khác
- **Outbox Pattern**: Ghi events vào DB trước, publish sau
- **Event Consumers**: Projection, Reporting, QR, Audit
- **Idempotency**: Tránh xử lý duplicate events

**Luồng xử lý:**
```
Command → Aggregate → Domain Event → Outbox → Event Bus → Consumers
```

### Package Separation

| Package | Mục đích | Dependencies |
|-----------|----------|--------------|
| `shared-kernel` | Base types, Result, Entity | None |
| `contracts` | Event schemas, DTOs | `shared-kernel` |
| `eventing` | Outbox, bus, retry logic | `contracts`, `persistence` |
| `persistence` | DB client, migrations | `shared-kernel` |
| `modules/*` | Business logic | `shared-kernel`, `contracts`, `eventing` |
| `apps/*` | Runtime entrypoints | `modules/*`, `eventing` |

## Consequences

### ✅ Positive

1. **Clear Boundaries**: Package boundaries become enforcement mechanism
2. **Testability**: Domain code framework-agnostic, dễ test
3. **Scalability**: Workers scale independently với API
4. **Consistency**: Shared contracts đảm bảo type safety
5. **Maintainability**: Mỗi bounded context có structure rõ ràng

### ⚠️ Negative

1. **Initial Complexity**: Cần setup infrastructure (outbox, idempotency)
2. **Learning Curve**: Team cần hiểu DDD + Hexagonal patterns
3. **Boilerplate**: Nhiều files cho mỗi feature (command, handler, validator)

### 🔧 Mitigations

1. **Code Generators**: Tự động tạo skeleton cho commands, events
2. **Documentation**: `/docs/architecture/` chi tiết với examples
3. **Shared Packages**: `eventing`, `shared-kernel` giảm boilerplate

## Alternatives Considered

### 1. Microservices

**Rejected**: Too complex for current scale, network overhead, eventual consistency challenges.

### 2. Traditional Layered Architecture

**Rejected**: Business logic coupled với framework, khó test và refactor.

### 3. Monorepo vs Multi-repo

**Monorepo chosen**:
- Easier code sharing giữa apps và packages
- Atomic changes across contexts
- Single CI/CD pipeline
- Consistent tooling (TypeScript, ESLint, Prettier)

## Related Decisions

- [Event Naming Convention](../event-catalog/README.md)
- [API Design Guidelines](./api/DESIGN.md) (if exists)
- [Testing Strategy](./TESTING.md) (if exists)

## References

- [Domain-Driven Design](https://domainlanguage.com/ddd/)
- [Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture/)
- [The Outbox Pattern](https://microservices.io/patterns/data/transactional-outbox.html)
- [Event-Driven Architecture](https://martinfowler.com/articles/201701-event-driven.html)

---

## Updates

| Date | Author | Change |
|------|--------|--------|
| 2024-XX-XX | Initial | Created ADR |
| 2024-XX-XX | Updated | Added eventing package details |
