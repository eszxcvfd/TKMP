/**
 * Inventory domain service.
 *
 * Handles the inbound.created.v1 event by updating the in-memory stock
 * ledger and publishing inventory.updated.v1 for further downstream
 * processing (e.g. reporting, QR trace).
 */
const { publish } = require('@warehouse/event-bus');
const { EVENTS, validateInventoryUpdated } = require('@warehouse/event-contracts');
const { ok, fail } = require('@warehouse/shared');
const repository = require('./inventory.repository');

/**
 * Process an inbound receipt event and update stock.
 *
 * @param {{ receiptId: string, sku: string, quantity: number, location: string }} eventPayload
 */
function handleInboundCreated(eventPayload) {
  try {
    const updated = repository.updateStock(
      eventPayload.sku,
      eventPayload.location,
      eventPayload.quantity,
    );

    const inventoryEvent = validateInventoryUpdated({
      receiptId: eventPayload.receiptId,
      sku: updated.sku,
      location: updated.location,
      newQuantity: updated.quantity,
      delta: eventPayload.quantity,
      occurredAt: new Date().toISOString(),
    });

    publish(EVENTS.INVENTORY_UPDATED, inventoryEvent);

    console.log(`[inventory-service] stock updated: ${updated.sku}@${updated.location} = ${updated.quantity}`);
    return ok(updated);
  } catch (err) {
    console.error('[inventory-service] error:', err.message);
    return fail(err);
  }
}

/**
 * Return current stock snapshot (for API queries).
 */
function getStockSnapshot() {
  return ok(repository.findAll());
}

module.exports = { handleInboundCreated, getStockSnapshot };
