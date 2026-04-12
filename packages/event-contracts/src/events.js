/**
 * Canonical event-name registry.
 *
 * Versioned names follow the pattern: <domain>.<entity>.<verb>.<version>
 * Bumping the version creates a new contract; consumers opt-in by subscribing
 * to the new name – enabling zero-downtime migrations.
 */
const EVENTS = {
  INBOUND_CREATED: 'inbound.created.v1',
  INVENTORY_UPDATED: 'inventory.updated.v1',
  AUDIT_LOGGED: 'audit.logged.v1',
};

module.exports = { EVENTS };
