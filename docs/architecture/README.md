# Architecture Documentation

This folder contains comprehensive documentation for the warehouse system architecture.

## 📚 Available Documents

### Core Architecture
- **[ARCHITECTURE_OVERVIEW.md](./ARCHITECTURE_OVERVIEW.md)** - Tài liệu chi tiết về kiến trúc hệ thống
  - DDD + Hexagonal + Event-Driven Architecture
  - Monorepo structure
  - Bounded contexts (9 domains)
  - Eventing patterns (Outbox, Idempotency)
  - Code examples và best practices
  - C4 diagrams

### Architecture Decision Records (ADR)
- **[0001-monorepo-ddd-hexagonal-event-driven.md](../adr/0001-monorepo-ddd-hexagonal-event-driven.md)** - Quyết định về kiến trúc monorepo

### Event Catalog
- **[Event Catalog](../event-catalog/README.md)** - Danh mục các integration events

---

## 🏗️ Quick Reference

### System Overview

```
warehouse-system/
├─ apps/                          # Runtime applications
│  ├─ web/                        # Frontend (Vercel)
│  ├─ api-gateway/                # HTTP API entrypoint
│  ├─ workers/                    # Background jobs & consumers
│  └─ scheduler/                  # Cron & dead-letter tools
│
├─ packages/                      # Shared packages
│  ├─ shared-kernel/              # Base types, Result, Entity
│  ├─ contracts/                  # Event & DTO contracts
│  ├─ eventing/                   # Outbox, bus, retry logic
│  ├─ observability/              # Tracing & logging
│  ├─ persistence/                # DB & migrations
│  ├─ cache/                      # Redis adapters
│  ├─ media/                      # Cloudinary adapters
│  └─ modules/                    # Bounded contexts
│     ├─ auth/                    # Identity & Access
│     ├─ procurement/             # Purchase orders
│     ├─ inbound/                 # Goods receipt
│     ├─ inventory/               # Stock management
│     ├─ outbound/                # Order fulfillment
│     ├─ transfer/                # Warehouse transfers
│     ├─ qc/                      # Quality control
│     ├─ qr/                      # QR tracing
│     └─ reporting/               # Analytics & reports
│
├─ infra/                         # Infrastructure
│  ├─ docker/
│  ├─ db/
│  │  ├─ migrations/
│  │  └─ seeds/
│  └─ scripts/
│
└─ docs/                          # Documentation
   ├─ architecture/               # This folder
   ├─ event-catalog/              # Event schemas
   └─ adr/                        # Architecture decisions
```

### Bounded Contexts

| Context | Description | Key Aggregates |
|---------|-------------|----------------|
| **Auth** | Identity & Access Management | User, Role, Session |
| **Procurement** | Purchase orders & suppliers | PurchaseOrder, Supplier |
| **Inbound** | Goods receipt processing | GoodsReceipt, Pallet |
| **Inventory** | Stock management | InventoryItem, StockLedger |
| **Outbound** | Order fulfillment | OutboundOrder, PickingList |
| **Transfer** | Inter-warehouse transfers | TransferOrder |
| **QC** | Quality control | QualityCheck |
| **QR** | QR code generation & tracing | QRTag |
| **Reporting** | Analytics & dashboards | Report |

### Event-Driven Patterns

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Command   │────▶│  Aggregate  │────▶│ Domain Event│
│   Handler   │     │   Method    │     │   Raised    │
└─────────────┘     └─────────────┘     └─────────────┘
                                                │
                                                ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Consumer   │◀────│ Event Bus   │◀────│   Outbox    │
│ (Projection)│     │  (QStash)   │     │   Writer    │
└─────────────┘     └─────────────┘     └─────────────┘
```

---

## 🎯 Architectural Principles

1. **Domain code stays framework-agnostic**
2. **Application code depends on ports, not concrete adapters**
3. **Integration events are versioned and transport-agnostic**
4. **Publish through outbox; consume with idempotency**
5. **Cross-module dependencies go through package boundaries**

---

## 📖 For Developers

**Before implementing any feature:**

1. Read [ARCHITECTURE_OVERVIEW.md](./ARCHITECTURE_OVERVIEW.md)
2. Understand your bounded context structure
3. Check existing modules for patterns
4. Follow the 5-layer structure:
   - `presentation/` - Controllers & DTOs
   - `application/` - Commands, Queries, Services
   - `domain/` - Aggregates, Entities, Events
   - `ports/` - Inbound & Outbound abstractions
   - `infrastructure/` - Adapters & implementations

### Example: Adding a new command

```
packages/modules/inventory/
└─ application/
   └─ commands/
      └─ reserve-stock/
         ├─ command.ts          # Command definition
         ├─ handler.ts          # Handler implementation
         └─ validator.ts        # Input validation
```

### Example: Adding a domain event

```
packages/modules/inventory/
└─ domain/
   └─ events/
      └─ stock-reserved.event.ts
```

See [ARCHITECTURE_OVERVIEW.md](./ARCHITECTURE_OVERVIEW.md) for complete code examples.

---

## 🔗 Related Documentation

- [API Documentation](./api/) - HTTP endpoints
- [Database Schema](../infra/db/) - Migrations & seeds
- [Event Catalog](../event-catalog/) - Event schemas & versioning
- [ADR](../adr/) - Architecture decision records

---

## 📝 Contributing

When updating architecture:

1. Update relevant `.md` files in `/docs`
2. Follow existing patterns in bounded contexts
3. Add code examples if introducing new patterns
4. Update this README with new references
