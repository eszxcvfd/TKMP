/**
 * Worker – event consumer entry point.
 *
 * Subscribes to integration events and dispatches them to the appropriate
 * domain service handler.  This fan-out topology mirrors what a real
 * message broker (QStash, Redis Streams, BullMQ) would deliver to
 * separate worker replicas in production.
 *
 * To replace the in-memory bus with QStash:
 *   1. Change packages/event-bus/src/index.js to use the QStash SDK.
 *   2. Deploy this file as a Cloudflare Worker webhook receiver.
 *   3. No changes needed in inbound-service or this consumer file.
 */
const { subscribe } = require('@warehouse/event-bus');
const { EVENTS } = require('@warehouse/event-contracts');
const inventoryService = require('@warehouse/inventory-service');
const auditService = require('@warehouse/audit-service');

/**
 * Wire up all event subscriptions.
 *
 * Each handler runs independently – a failure in one does not affect others.
 */
function startWorker() {
  // inbound.created.v1 → update stock
  subscribe(EVENTS.INBOUND_CREATED, (payload) => {
    console.log(`[worker] received ${EVENTS.INBOUND_CREATED}`, payload.receiptId);
    inventoryService.handleInboundCreated(payload);
  });

  // inbound.created.v1 → record audit log (parallel consumer)
  subscribe(EVENTS.INBOUND_CREATED, (payload) => {
    console.log(`[worker] received ${EVENTS.INBOUND_CREATED} (audit)`, payload.receiptId);
    auditService.handleInboundCreated(payload);
  });

  // inventory.updated.v1 → log (placeholder for reporting/QR trace)
  subscribe(EVENTS.INVENTORY_UPDATED, (payload) => {
    console.log(`[worker] inventory updated – sku=${payload.sku} newQty=${payload.newQuantity}`);
    // TODO: forward to reporting-service / QR trace when implemented
  });

  // audit.logged.v1 → log (placeholder for monitoring/alerting)
  subscribe(EVENTS.AUDIT_LOGGED, (payload) => {
    console.log(`[worker] audit entry – action=${payload.action} entity=${payload.entityId}`);
    // TODO: forward to observability platform (e.g. DataDog, Sentry)
  });

  console.log('[worker] subscriptions registered – waiting for events…');
}

// Auto-start when run directly; otherwise let the caller invoke startWorker().
if (require.main === module) {
  startWorker();
}

module.exports = { startWorker };
