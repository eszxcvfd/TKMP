/**
 * Inbound domain service.
 *
 * Creates an inbound receipt entity and publishes an integration event so
 * downstream consumers (inventory, audit) can react without tight coupling.
 */
const { randomUUID } = require('crypto');
const { publish } = require('@warehouse/event-bus');
const { EVENTS, validateInboundCreated } = require('@warehouse/event-contracts');
const { ok, fail } = require('@warehouse/shared');
const repository = require('./inbound.repository');

/**
 * Create a new inbound receipt and emit inbound.created.v1.
 *
 * @param {{ sku: string, quantity: number, location: string, createdBy?: string }} dto
 */
function createInboundReceipt(dto) {
  try {
    const receipt = {
      id: randomUUID(),
      sku: dto.sku,
      quantity: Number(dto.quantity),
      location: dto.location,
      createdBy: dto.createdBy || 'system',
      status: 'RECEIVED',
      createdAt: new Date().toISOString(),
    };

    if (!Number.isFinite(receipt.quantity) || receipt.quantity <= 0) {
      throw new Error('quantity must be a positive finite number');
    }

    // Persist (in-memory for now)
    repository.save(receipt);

    // Build and validate the integration event payload
    const eventPayload = validateInboundCreated({
      receiptId: receipt.id,
      sku: receipt.sku,
      quantity: receipt.quantity,
      location: receipt.location,
      createdBy: receipt.createdBy,
      occurredAt: receipt.createdAt,
    });

    // Publish event – in-memory bus fires synchronously in local dev;
    // with QStash/Redis the call becomes async and returns a message ID.
    publish(EVENTS.INBOUND_CREATED, eventPayload);

    console.log(`[inbound-service] receipt created: ${receipt.id}`);
    return ok(receipt);
  } catch (err) {
    console.error('[inbound-service] error:', err.message);
    return fail(err);
  }
}

module.exports = { createInboundReceipt };
