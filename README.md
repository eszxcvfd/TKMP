# Warehouse System

Monorepo for a warehouse management platform built with **Node.js + React** using an **event-driven architecture** (SPX Express style).

---

## Architecture overview

```
Browser (React)
  └─► API Gateway  (Express – apps/api-gateway/server.js)
        ├─► inbound-service   – creates receipt, publishes inbound.created.v1
        │                                │
        │               ┌────────────────┘ (via in-memory event bus)
        │               ▼
        │         Worker (apps/worker)
        │           ├─► inventory-service  – updates stock, publishes inventory.updated.v1
        │           └─► audit-service      – records audit log, publishes audit.logged.v1
        │
        ├─► GET /api/inventory  – read current stock
        └─► GET /api/audit      – read audit trail
```

### Package layout

| Path | Purpose |
|------|---------|
| `apps/web` | React frontend (Vite) – inbound form + activity log |
| `apps/api-gateway` | Express REST API – routes + orchestration |
| `apps/worker` | Event consumer – fans out events to service handlers |
| `services/inbound-service` | Domain: create inbound receipts |
| `services/inventory-service` | Domain: manage stock ledger |
| `services/audit-service` | Domain: immutable audit trail |
| `packages/event-bus` | In-memory pub/sub (swap to QStash/Redis here) |
| `packages/event-contracts` | Versioned event names + payload validators |
| `packages/shared` | Result helper, error classes, HTTP response envelopes |

Existing TypeScript scaffolds (`packages/eventing`, `packages/shared-kernel`, `packages/contracts`, …) remain untouched alongside the new JavaScript template.

---

## How to run (local dev)

### Prerequisites

- Node.js >= 18
- pnpm >= 10 (`npm i -g pnpm`)

### Install

```bash
pnpm install
```

### Start API gateway (port 4000)

```bash
node apps/api-gateway/server.js
# or
pnpm dev:api
```

### Start React frontend (port 3000)

```bash
pnpm dev:web
```

### Start both together

```bash
pnpm dev
```

---

## Example curl

```bash
# Create an inbound receipt
curl -X POST http://localhost:4000/api/inbound \
  -H "Content-Type: application/json" \
  -d '{"sku":"SKU-00123","quantity":50,"location":"ZONE-A-01"}'

# Check inventory
curl http://localhost:4000/api/inventory

# Check audit log
curl http://localhost:4000/api/audit

# Health check
curl http://localhost:4000/health
```

Expected response for `POST /api/inbound`:

```json
{
  "success": true,
  "data": {
    "id": "...",
    "sku": "SKU-00123",
    "quantity": 50,
    "location": "ZONE-A-01",
    "status": "RECEIVED",
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "meta": { "event": "inbound.created.v1" }
}
```

---

## Replacing the in-memory bus with a real queue

The entire event infrastructure is isolated in **`packages/event-bus/src/index.js`**.
It currently uses Node's built-in `EventEmitter`. To migrate to a real queue:

### QStash (Cloudflare-native, serverless)

```js
// packages/event-bus/src/index.js
const { Client } = require('@upstash/qstash');
const client = new Client({ token: process.env.QSTASH_TOKEN });

async function publish(eventName, payload) {
  await client.publishJSON({
    url: process.env.WORKER_WEBHOOK_URL,
    body: { eventName, payload },
  });
}
// subscribe() becomes a webhook handler in apps/worker
```

### Redis Streams (BullMQ)

```js
const { Queue, Worker } = require('bullmq');
const queue = new Queue('events', { connection: { url: process.env.REDIS_URL } });

async function publish(eventName, payload) {
  await queue.add(eventName, payload);
}

function subscribe(eventName, handler) {
  new Worker('events', async (job) => {
    if (job.name === eventName) await handler(job.data);
  }, { connection: { url: process.env.REDIS_URL } });
}
```

**No changes are needed in any service file** – only `packages/event-bus/src/index.js` changes.

---

## Workspace commands

| Command | Description |
|---------|-------------|
| `pnpm install` | Install all dependencies |
| `pnpm dev:api` | Start API gateway (port 4000) |
| `pnpm dev:web` | Start React app (port 3000) |
| `pnpm dev` | Start both concurrently |
| `pnpm build` | Build all TypeScript packages |
| `pnpm typecheck` | Type-check all TypeScript packages |

## Architectural rules

1. Domain code stays framework-agnostic.
2. Application code depends on ports, not concrete adapters.
3. Integration events are versioned and transport-agnostic.
4. Publish through outbox; consume with idempotency.
5. Cross-module dependencies go through package boundaries.
