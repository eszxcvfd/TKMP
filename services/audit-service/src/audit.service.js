/**
 * Audit domain service.
 *
 * Records an immutable log entry for every business event it receives.
 * Publishing audit.logged.v1 allows external monitoring tools to index
 * or forward the entry without coupling to this service.
 */
const { randomUUID } = require('crypto');
const { publish } = require('@warehouse/event-bus');
const { EVENTS, validateAuditLogged } = require('@warehouse/event-contracts');
const { ok, fail } = require('@warehouse/shared');
const repository = require('./audit.repository');

/**
 * Record an audit entry derived from an inbound receipt event.
 *
 * @param {{ receiptId: string, sku: string, createdBy?: string }} eventPayload
 */
function handleInboundCreated(eventPayload) {
  try {
    const entry = repository.append({
      id: randomUUID(),
      action: 'INBOUND_RECEIPT_CREATED',
      entityId: eventPayload.receiptId,
      actorId: eventPayload.createdBy || 'system',
      meta: { sku: eventPayload.sku, quantity: eventPayload.quantity, location: eventPayload.location },
      createdAt: new Date().toISOString(),
    });

    const auditEvent = validateAuditLogged({
      auditId: entry.id,
      action: entry.action,
      entityId: entry.entityId,
      actorId: entry.actorId,
      occurredAt: entry.createdAt,
    });

    publish(EVENTS.AUDIT_LOGGED, auditEvent);

    console.log(`[audit-service] log entry recorded: ${entry.id} – ${entry.action}`);
    return ok(entry);
  } catch (err) {
    console.error('[audit-service] error:', err.message);
    return fail(err);
  }
}

/**
 * Return the full audit trail (for API queries).
 */
function getAuditLog() {
  return ok(repository.findAll());
}

module.exports = { handleInboundCreated, getAuditLog };
