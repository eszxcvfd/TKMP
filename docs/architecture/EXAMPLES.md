# Code Examples - Bounded Context Implementation

Các ví dụ code mẫu cho từng bounded context theo kiến trúc DDD + Hexagonal.

---

## 1. Inventory Module - Reserve Stock Flow

### 1.1 Domain Layer

```typescript
// packages/modules/inventory/domain/aggregates/inventory-item.aggregate.ts

import { AggregateRoot } from '@warehouse/shared-kernel';
import { DomainEvent } from '@warehouse/shared-kernel';

interface InventoryItemProps {
  id: string;
  sku: string;
  availableQty: number;
  reservedQty: number;
  binLocation: BinLocation;
  version: number;
}

export class InventoryItem extends AggregateRoot {
  private id: string;
  private sku: string;
  private availableQty: number;
  private reservedQty: number;
  private binLocation: BinLocation;
  private version: number;

  constructor(props: InventoryItemProps) {
    super();
    this.id = props.id;
    this.sku = props.sku;
    this.availableQty = props.availableQty;
    this.reservedQty = props.reservedQty;
    this.binLocation = props.binLocation;
    this.version = props.version;
  }

  // Getters
  getId(): string { return this.id; }
  getSku(): string { return this.sku; }
  getAvailableQty(): number { return this.availableQty; }
  getReservedQty(): number { return this.reservedQty; }

  // Domain methods
  reserve(quantity: number, correlationId: string): void {
    if (this.availableQty < quantity) {
      throw new Error('INSUFFICIENT_STOCK');
    }

    const previousQty = this.availableQty;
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
        availableBefore: previousQty,
        availableAfter: this.availableQty,
        binLocation: this.binLocation.toValue(),
      },
      metadata: {
        source: 'api',
        traceId: correlationId,
      },
    });
  }

  releaseReservation(quantity: number, correlationId: string): void {
    if (this.reservedQty < quantity) {
      throw new Error('INVALID_RELEASE_QUANTITY');
    }

    this.reservedQty -= quantity;
    this.availableQty += quantity;

    this.addDomainEvent({
      eventId: crypto.randomUUID(),
      eventType: 'inventory.stock_released.v1',
      aggregateId: this.id,
      aggregateType: 'InventoryItem',
      correlationId,
      occurredAt: new Date().toISOString(),
      version: this.version + 1,
      payload: {
        inventoryItemId: this.id,
        sku: this.sku,
        quantity,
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

### 1.2 Application Layer - Command

```typescript
// packages/modules/inventory/application/commands/reserve-stock/command.ts

export interface ReserveStockCommand {
  inventoryItemId: string;
  quantity: number;
  correlationId: string;
  actorId?: string;
}
```

```typescript
// packages/modules/inventory/application/commands/reserve-stock/handler.ts

import { Result } from '@warehouse/shared-kernel';
import { InventoryRepositoryPort } from '../../../ports/outbound/inventory-repository.port';
import { OutboxWriter } from '@warehouse/eventing';
import { UnitOfWork } from '@warehouse/persistence';
import { ReserveStockCommand } from './command';

export class ReserveStockHandler {
  constructor(
    private readonly repo: InventoryRepositoryPort,
    private readonly outbox: OutboxWriter,
    private readonly uow: UnitOfWork,
  ) {}

  async execute(command: ReserveStockCommand): Promise<Result<void>> {
    return this.uow.execute(async (trx) => {
      // 1. Load aggregate
      const item = await this.repo.findById(command.inventoryItemId, trx);
      
      if (!item) {
        return Result.fail(new Error('ITEM_NOT_FOUND'));
      }

      // 2. Execute domain logic
      try {
        item.reserve(command.quantity, command.correlationId);
      } catch (error) {
        return Result.fail(error);
      }

      // 3. Save aggregate + outbox in same transaction
      await this.repo.save(item, trx);
      await this.outbox.save(item.pullDomainEvents(), trx);

      return Result.ok();
    });
  }
}
```

```typescript
// packages/modules/inventory/application/commands/reserve-stock/validator.ts

import { ReserveStockCommand } from './command';

export class ReserveStockValidator {
  validate(command: ReserveStockCommand): string[] {
    const errors: string[] = [];

    if (!command.inventoryItemId) {
      errors.push('inventoryItemId is required');
    }

    if (!command.quantity || command.quantity <= 0) {
      errors.push('quantity must be greater than 0');
    }

    if (!command.correlationId) {
      errors.push('correlationId is required');
    }

    return errors;
  }
}
```

### 1.3 Ports Layer

```typescript
// packages/modules/inventory/ports/outbound/inventory-repository.port.ts

import { InventoryItem } from '../../domain/aggregates/inventory-item.aggregate';

export interface InventoryRepositoryPort {
  findById(id: string, trx?: Transaction): Promise<InventoryItem | null>;
  findBySku(sku: string, trx?: Transaction): Promise<InventoryItem | null>;
  save(item: InventoryItem, trx?: Transaction): Promise<void>;
  findLowStockItems(threshold: number): Promise<InventoryItem[]>;
}
```

### 1.4 Infrastructure Layer - Repository

```typescript
// packages/modules/inventory/infrastructure/repositories/postgres-inventory.repository.ts

import { InventoryRepositoryPort } from '../../ports/outbound/inventory-repository.port';
import { InventoryItem } from '../../domain/aggregates/inventory-item.aggregate';

interface InventoryItemRow {
  id: string;
  sku: string;
  available_qty: number;
  reserved_qty: number;
  bin_location: string;
  version: number;
}

export class PostgresInventoryRepository implements InventoryRepositoryPort {
  constructor(private readonly db: Database) {}

  async findById(id: string, trx?: Transaction): Promise<InventoryItem | null> {
    const query = trx || this.db;
    const row = await query.oneOrNone<InventoryItemRow>(`
      SELECT * FROM inventory_items WHERE id = $1
    `, [id]);

    if (!row) return null;

    return this.mapToAggregate(row);
  }

  async findBySku(sku: string, trx?: Transaction): Promise<InventoryItem | null> {
    const query = trx || this.db;
    const row = await query.oneOrNone<InventoryItemRow>(`
      SELECT * FROM inventory_items WHERE sku = $1
    `, [sku]);

    if (!row) return null;

    return this.mapToAggregate(row);
  }

  async save(item: InventoryItem, trx?: Transaction): Promise<void> {
    const query = trx || this.db;
    
    await query.none(`
      INSERT INTO inventory_items (id, sku, available_qty, reserved_qty, bin_location, version, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      ON CONFLICT (id) DO UPDATE SET
        available_qty = EXCLUDED.available_qty,
        reserved_qty = EXCLUDED.reserved_qty,
        bin_location = EXCLUDED.bin_location,
        version = EXCLUDED.version,
        updated_at = NOW()
    `, [
      item.getId(),
      item.getSku(),
      item.getAvailableQty(),
      item.getReservedQty(),
      item.getBinLocation().toValue(),
      item.getVersion(),
    ]);
  }

  async findLowStockItems(threshold: number): Promise<InventoryItem[]> {
    const rows = await this.db.manyOrNone<InventoryItemRow>(`
      SELECT * FROM inventory_items WHERE available_qty < $1
    `, [threshold]);

    return rows.map(row => this.mapToAggregate(row));
  }

  private mapToAggregate(row: InventoryItemRow): InventoryItem {
    return new InventoryItem({
      id: row.id,
      sku: row.sku,
      availableQty: row.available_qty,
      reservedQty: row.reserved_qty,
      binLocation: new BinLocation(row.bin_location),
      version: row.version,
    });
  }
}
```

### 1.5 Presentation Layer - Controller

```typescript
// packages/modules/inventory/presentation/http/inventory.controller.ts

import { Request, Response } from 'express';
import { ReserveStockHandler } from '../../application/commands/reserve-stock/handler';
import { ReserveStockCommand } from '../../application/commands/reserve-stock/command';
import { ReserveStockValidator } from '../../application/commands/reserve-stock/validator';

export class InventoryController {
  constructor(
    private readonly reserveStockHandler: ReserveStockHandler,
  ) {}

  async reserveStock(req: Request, res: Response): Promise<void> {
    // 1. Validate input
    const validator = new ReserveStockValidator();
    const command: ReserveStockCommand = {
      inventoryItemId: req.body.inventoryItemId,
      quantity: req.body.quantity,
      correlationId: req.headers['x-correlation-id'] as string || crypto.randomUUID(),
      actorId: req.user?.id,
    };

    const validationErrors = validator.validate(command);
    if (validationErrors.length > 0) {
      res.status(400).json({ errors: validationErrors });
      return;
    }

    // 2. Execute command
    const result = await this.reserveStockHandler.execute(command);

    // 3. Return response
    if (result.isSuccess()) {
      res.status(202).json({
        message: 'Stock reserved successfully',
        correlationId: command.correlationId,
      });
    } else {
      res.status(422).json({
        error: result.getError().message,
        correlationId: command.correlationId,
      });
    }
  }
}
```

---

## 2. Eventing - Outbox Pattern

### 2.1 Outbox Message

```typescript
// packages/eventing/core/outbox-message.ts

export interface OutboxMessage {
  id: string;
  aggregateId: string;
  aggregateType: string;
  eventType: string;
  topic: string;
  payload: unknown;
  correlationId: string;
  causationId?: string;
  status: 'pending' | 'published' | 'failed';
  retryCount: number;
  occurredAt: string;
  publishedAt?: string;
  createdAt: string;
}
```

### 2.2 Outbox Writer

```typescript
// packages/eventing/outbox/outbox-writer.ts

import { DomainEvent } from '../core/domain-event';
import { OutboxRepository } from './outbox.repository';

export class OutboxWriter {
  constructor(private readonly repo: OutboxRepository) {}

  async save(events: DomainEvent[], trx?: Transaction): Promise<void> {
    for (const event of events) {
      const message = this.mapEventToMessage(event);
      await this.repo.insert(message, trx);
    }
  }

  private mapEventToMessage(event: DomainEvent): OutboxMessage {
    return {
      id: event.eventId,
      aggregateId: event.aggregateId,
      aggregateType: event.aggregateType,
      eventType: event.eventType,
      topic: this.resolveTopic(event.eventType),
      payload: event.payload,
      correlationId: event.correlationId,
      causationId: event.causationId,
      status: 'pending',
      retryCount: 0,
      occurredAt: event.occurredAt,
      createdAt: new Date().toISOString(),
    };
  }

  private resolveTopic(eventType: string): string {
    const context = eventType.split('.')[0];
    return `${context}-events`;
  }
}
```

### 2.3 Outbox Relay Worker

```typescript
// packages/eventing/outbox/outbox-relay.worker.ts

import { OutboxRepository } from './outbox.repository';
import { EventBusPort } from '../ports/event-bus.port';

export class OutboxRelayWorker {
  constructor(
    private readonly outboxRepo: OutboxRepository,
    private readonly eventBus: EventBusPort,
    private readonly logger: Logger,
  ) {}

  async run(batchSize: number = 100): Promise<void> {
    const messages = await this.outboxRepo.findPending(batchSize);

    this.logger.info('Processing outbox messages', { count: messages.length });

    for (const message of messages) {
      try {
        await this.publishMessage(message);
        await this.outboxRepo.markPublished(message.id);
        this.logger.debug('Message published', { eventId: message.id });
      } catch (error) {
        await this.handlePublishError(message, error);
      }
    }
  }

  private async publishMessage(message: OutboxMessage): Promise<void> {
    await this.eventBus.publish(message.topic, {
      eventId: message.id,
      eventType: message.eventType,
      aggregateId: message.aggregateId,
      payload: message.payload,
      correlationId: message.correlationId,
      occurredAt: message.occurredAt,
    });
  }

  private async handlePublishError(
    message: OutboxMessage,
    error: Error,
  ): Promise<void> {
    const maxRetries = 3;
    
    if (message.retryCount >= maxRetries) {
      await this.outboxRepo.markFailed(message.id, error.message);
      this.logger.error('Message failed after max retries', {
        eventId: message.id,
        error: error.message,
      });
    } else {
      await this.outboxRepo.incrementRetry(message.id);
      this.logger.warn('Message publish failed, will retry', {
        eventId: message.id,
        retryCount: message.retryCount + 1,
        error: error.message,
      });
    }
  }
}
```

---

## 3. Event Consumer with Idempotency

```typescript
// packages/eventing/consumers/inventory-projection.consumer.ts

import { DomainEvent } from '../core/domain-event';
import { IdempotencyStore } from '../core/idempotency-record';
import { InventoryReadModelProjector } from '../../modules/inventory/infrastructure/projections/inventory-read-model.projector';

export class InventoryProjectionConsumer {
  constructor(
    private readonly idempotency: IdempotencyStore,
    private readonly projector: InventoryReadModelProjector,
    private readonly logger: Logger,
  ) {}

  async handle(event: DomainEvent): Promise<void> {
    const consumerName = 'inventory-projection';
    const idempotencyKey = `${event.eventId}:${consumerName}`;

    // 1. Check idempotency
    if (await this.idempotency.exists(idempotencyKey)) {
      this.logger.debug('Event already processed, skipping', {
        eventId: event.eventId,
        eventType: event.eventType,
      });
      return;
    }

    // 2. Project event to read model
    try {
      await this.projector.project(event);
      
      // 3. Mark as processed
      await this.idempotency.save(idempotencyKey, consumerName);
      
      this.logger.info('Event projected successfully', {
        eventId: event.eventId,
        eventType: event.eventType,
      });
    } catch (error) {
      this.logger.error('Failed to project event', {
        eventId: event.eventId,
        eventType: event.eventType,
        error: error.message,
      });
      throw error; // Re-throw to trigger retry
    }
  }
}
```

```typescript
// packages/modules/inventory/infrastructure/projections/inventory-read-model.projector.ts

import { DomainEvent } from '@warehouse/eventing';

export class InventoryReadModelProjector {
  constructor(private readonly db: Database) {}

  async project(event: DomainEvent): Promise<void> {
    switch (event.eventType) {
      case 'inventory.stock_reserved.v1':
        await this.handleStockReserved(event);
        break;
      case 'inventory.stock_increased.v1':
        await this.handleStockIncreased(event);
        break;
      case 'inventory.stock_released.v1':
        await this.handleStockReleased(event);
        break;
      default:
        // Event not relevant for this projection
        break;
    }
  }

  private async handleStockReserved(event: DomainEvent): Promise<void> {
    const payload = event.payload as {
      inventoryItemId: string;
      availableAfter: number;
      reservedQty: number;
    };

    await this.db.none(`
      UPDATE inventory_read_models
      SET 
        available_quantity = $1,
        reserved_quantity = reserved_quantity + $2,
        last_reserved_at = NOW(),
        updated_at = NOW()
      WHERE id = $3
    `, [payload.availableAfter, payload.quantity, payload.inventoryItemId]);
  }

  private async handleStockIncreased(event: DomainEvent): Promise<void> {
    const payload = event.payload as {
      inventoryItemId: string;
      quantity: number;
    };

    await this.db.none(`
      UPDATE inventory_read_models
      SET 
        available_quantity = available_quantity + $1,
        total_in_quantity = total_in_quantity + $1,
        last_increased_at = NOW(),
        updated_at = NOW()
      WHERE id = $2
    `, [payload.quantity, payload.inventoryItemId]);
  }

  private async handleStockReleased(event: DomainEvent): Promise<void> {
    const payload = event.payload as {
      inventoryItemId: string;
      quantity: number;
    };

    await this.db.none(`
      UPDATE inventory_read_models
      SET 
        available_quantity = available_quantity + $1,
        reserved_quantity = reserved_quantity - $1,
        updated_at = NOW()
      WHERE id = $2
    `, [payload.quantity, payload.inventoryItemId]);
  }
}
```

---

## 4. Shared Kernel - Base Classes

```typescript
// packages/shared-kernel/core/aggregate-root.ts

import { DomainEvent } from './domain-event';

export abstract class AggregateRoot {
  private domainEvents: DomainEvent[] = [];

  protected addDomainEvent(event: DomainEvent): void {
    this.domainEvents.push(event);
  }

  pullDomainEvents(): DomainEvent[] {
    const events = [...this.domainEvents];
    this.domainEvents = [];
    return events;
  }

  peekDomainEvents(): DomainEvent[] {
    return [...this.domainEvents];
  }
}
```

```typescript
// packages/shared-kernel/core/result.ts

export class Result<T> {
  private constructor(
    private readonly success: boolean,
    private readonly value?: T,
    private readonly error?: Error,
  ) {}

  static ok<T>(value?: T): Result<T> {
    return new Result(true, value);
  }

  static fail<T>(error: Error): Result<T> {
    return new Result(false, undefined, error);
  }

  isSuccess(): boolean {
    return this.success;
  }

  isFailure(): boolean {
    return !this.success;
  }

  getValue(): T | undefined {
    return this.value;
  }

  getError(): Error | undefined {
    return this.error;
  }

  map<U>(fn: (value: T) => U): Result<U> {
    if (this.isSuccess() && this.value !== undefined) {
      return Result.ok(fn(this.value));
    }
    return Result.fail(this.error!);
  }

  flatMap<U>(fn: (value: T) => Result<U>): Result<U> {
    if (this.isSuccess() && this.value !== undefined) {
      return fn(this.value);
    }
    return Result.fail(this.error!);
  }
}
```

```typescript
// packages/shared-kernel/core/value-object.ts

export abstract class ValueObject<T> {
  protected readonly value: T;

  constructor(value: T) {
    this.validate(value);
    this.value = value;
  }

  protected abstract validate(value: T): void;

  toValue(): T {
    return this.value;
  }

  equals(other: ValueObject<T>): boolean {
    return JSON.stringify(this.value) === JSON.stringify(other.value);
  }
}
```

---

## 5. Procurement Module - Create PO Flow

### 5.1 Domain Event

```typescript
// packages/modules/procurement/domain/events/po-created.event.ts

export interface PurchaseOrderCreatedEvent {
  eventId: string;
  eventType: 'procurement.po_created.v1';
  aggregateId: string;
  correlationId: string;
  occurredAt: string;
  version: number;
  payload: {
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
  };
  metadata: {
    source: 'api' | 'worker' | 'system';
    traceId: string;
    actorId?: string;
  };
}
```

### 5.2 Aggregate

```typescript
// packages/modules/procurement/domain/aggregates/purchase-order.aggregate.ts

import { AggregateRoot } from '@warehouse/shared-kernel';

export class PurchaseOrder extends AggregateRoot {
  private id: string;
  private poNumber: string;
  private supplierId: string;
  private supplierName: string;
  private items: PurchaseOrderItem[];
  private status: 'draft' | 'pending' | 'approved' | 'cancelled';
  private expectedDeliveryDate: Date;
  private version: number;

  constructor(props: PurchaseOrderProps) {
    super();
    this.id = props.id;
    this.poNumber = props.poNumber;
    this.supplierId = props.supplierId;
    this.supplierName = props.supplierName;
    this.items = props.items;
    this.status = 'draft';
    this.expectedDeliveryDate = props.expectedDeliveryDate;
    this.version = 0;
  }

  static create(props: CreatePurchaseOrderProps): PurchaseOrder {
    const po = new PurchaseOrder({
      id: crypto.randomUUID(),
      poNumber: this.generatePONumber(),
      ...props,
    });

    po.addDomainEvent({
      eventId: crypto.randomUUID(),
      eventType: 'procurement.po_created.v1',
      aggregateId: po.id,
      correlationId: props.correlationId,
      occurredAt: new Date().toISOString(),
      version: 1,
      payload: {
        purchaseOrderId: po.id,
        poNumber: po.poNumber,
        supplierId: po.supplierId,
        supplierName: po.supplierName,
        items: po.items.map(item => ({
          itemId: item.id,
          sku: item.sku,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        totalAmount: po.calculateTotal(),
        expectedDeliveryDate: po.expectedDeliveryDate.toISOString(),
      },
      metadata: {
        source: 'api',
        traceId: props.correlationId,
        actorId: props.actorId,
      },
    });

    return po;
  }

  private calculateTotal(): number {
    return this.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  }

  private static generatePONumber(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `PO-${year}${month}-${random}`;
  }
}
```

---

## 6. Testing Examples

### 6.1 Domain Test (Pure, No Mocks)

```typescript
// packages/modules/inventory/domain/aggregates/inventory-item.aggregate.test.ts

import { InventoryItem } from './inventory-item.aggregate';
import { BinLocation } from '../value-objects/bin-location.vo';

describe('InventoryItem', () => {
  describe('reserve', () => {
    it('should reduce available quantity and increase reserved quantity', () => {
      const item = new InventoryItem({
        id: 'item-1',
        sku: 'SKU-001',
        availableQty: 100,
        reservedQty: 0,
        binLocation: new BinLocation('A-01-02'),
        version: 0,
      });

      item.reserve(30, 'corr-123');

      expect(item.getAvailableQty()).toBe(70);
      expect(item.getReservedQty()).toBe(30);
    });

    it('should throw error when reserving more than available', () => {
      const item = new InventoryItem({
        id: 'item-1',
        sku: 'SKU-001',
        availableQty: 10,
        reservedQty: 0,
        binLocation: new BinLocation('A-01-02'),
        version: 0,
      });

      expect(() => item.reserve(20, 'corr-123')).toThrow('INSUFFICIENT_STOCK');
    });

    it('should emit domain event', () => {
      const item = new InventoryItem({
        id: 'item-1',
        sku: 'SKU-001',
        availableQty: 100,
        reservedQty: 0,
        binLocation: new BinLocation('A-01-02'),
        version: 0,
      });

      item.reserve(30, 'corr-123');

      const events = item.pullDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('inventory.stock_reserved.v1');
      expect(events[0].payload.quantity).toBe(30);
    });
  });
});
```

### 6.2 Application Test (With Mock Ports)

```typescript
// packages/modules/inventory/application/commands/reserve-stock/handler.test.ts

import { ReserveStockHandler } from './handler';
import { ReserveStockCommand } from './command';

describe('ReserveStockHandler', () => {
  let handler: ReserveStockHandler;
  let mockRepo: jest.Mocked<InventoryRepositoryPort>;
  let mockOutbox: jest.Mocked<OutboxWriter>;
  let mockUow: jest.Mocked<UnitOfWork>;

  beforeEach(() => {
    mockRepo = {
      findById: jest.fn(),
      save: jest.fn(),
    } as any;

    mockOutbox = {
      save: jest.fn(),
    } as any;

    mockUow = {
      execute: jest.fn((fn) => fn({})),
    } as any;

    handler = new ReserveStockHandler(mockRepo, mockOutbox, mockUow);
  });

  it('should reserve stock successfully', async () => {
    const mockItem = {
      reserve: jest.fn(),
      pullDomainEvents: jest.fn().mockReturnValue([]),
    };
    mockRepo.findById.mockResolvedValue(mockItem as any);

    const command: ReserveStockCommand = {
      inventoryItemId: 'item-1',
      quantity: 10,
      correlationId: 'corr-123',
    };

    const result = await handler.execute(command);

    expect(result.isSuccess()).toBe(true);
    expect(mockItem.reserve).toHaveBeenCalledWith(10, 'corr-123');
    expect(mockRepo.save).toHaveBeenCalledWith(mockItem, expect.anything());
  });

  it('should return failure when item not found', async () => {
    mockRepo.findById.mockResolvedValue(null);

    const command: ReserveStockCommand = {
      inventoryItemId: 'item-1',
      quantity: 10,
      correlationId: 'corr-123',
    };

    const result = await handler.execute(command);

    expect(result.isFailure()).toBe(true);
    expect(result.getError().message).toBe('ITEM_NOT_FOUND');
  });
});
```

---

## 7. Best Practices Checklist

### Domain Layer
- [ ] Business logic encapsulated trong aggregates
- [ ] Value objects immutable
- [ ] Domain events versioned
- [ ] Không dependencies với external libraries

### Application Layer
- [ ] Commands/queries tách biệt
- [ ] Ports injected qua constructor
- [ ] Transaction management tập trung
- [ ] Validation tách biệt (trước handler)

### Infrastructure Layer
- [ ] Implement ports, không tạo logic mới
- [ ] Mapping giữa DB entities và domain aggregates
- [ ] Error handling với retries
- [ ] Connection pooling và resource management

### Testing
- [ ] Domain tests: pure, no mocks
- [ ] Application tests: mock ports
- [ ] Infrastructure tests: integration với real DB
- [ ] E2E tests: happy path qua API
