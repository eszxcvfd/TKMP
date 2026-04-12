/**
 * Lightweight payload validators – no external library required.
 *
 * Each validator throws a descriptive Error when a required field is missing
 * or has the wrong type.  Replace these with Zod / Joi if the project grows.
 */
const { EVENTS } = require('./events');

/**
 * @param {object} payload
 * @returns {object} the validated payload (unchanged)
 */
function validateInboundCreated(payload) {
  const required = ['receiptId', 'sku', 'quantity', 'location'];
  for (const field of required) {
    if (payload[field] === undefined || payload[field] === null) {
      throw new Error(`${EVENTS.INBOUND_CREATED}: missing required field "${field}"`);
    }
  }
  if (typeof payload.quantity !== 'number' || payload.quantity <= 0) {
    throw new Error(`${EVENTS.INBOUND_CREATED}: "quantity" must be a positive number`);
  }
  return payload;
}

function validateInventoryUpdated(payload) {
  const required = ['sku', 'location', 'newQuantity'];
  for (const field of required) {
    if (payload[field] === undefined || payload[field] === null) {
      throw new Error(`${EVENTS.INVENTORY_UPDATED}: missing required field "${field}"`);
    }
  }
  return payload;
}

function validateAuditLogged(payload) {
  const required = ['action', 'entityId', 'actorId'];
  for (const field of required) {
    if (payload[field] === undefined || payload[field] === null) {
      throw new Error(`${EVENTS.AUDIT_LOGGED}: missing required field "${field}"`);
    }
  }
  return payload;
}

module.exports = { validateInboundCreated, validateInventoryUpdated, validateAuditLogged };
