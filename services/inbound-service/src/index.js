/**
 * inbound-service entry point.
 *
 * In production this service exposes its own HTTP interface or runs as a
 * Cloudflare Worker. For local dev it is imported directly by the API
 * gateway, keeping the process count low.
 */
const { createInboundReceipt } = require('./inbound.service');

module.exports = { createInboundReceipt };
