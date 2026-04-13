/**
 * API Gateway – Express HTTP server.
 *
 * Acts as the single entry point for all client requests.  Routes are kept
 * thin: they validate input, delegate to the appropriate service, and format
 * the HTTP response.  No business logic lives here.
 *
 * Architecture note: in production this layer runs on Cloudflare Workers
 * (Hono) or a Node.js host.  Swapping the HTTP framework only requires
 * changing this file – all service imports stay the same.
 */
const express = require('express');
const cors = require('cors');
const { startWorker } = require('@warehouse/worker');
const inboundService = require('@warehouse/inbound-service');
const inventoryService = require('@warehouse/inventory-service');
const auditService = require('@warehouse/audit-service');
const { successResponse, errorResponse } = require('@warehouse/shared');

const app = express();
app.use(cors());
app.use(express.json());

// ─── Health ──────────────────────────────────────────────────────────────────

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', ts: new Date().toISOString() });
});

// ─── Inbound ─────────────────────────────────────────────────────────────────

/**
 * POST /api/inbound
 * Body: { sku: string, quantity: number, location: string }
 *
 * Creates an inbound receipt and triggers the downstream event pipeline
 * (inventory update + audit log) via the in-memory event bus.
 */
app.post('/api/inbound', (req, res) => {
  const { sku, quantity, location } = req.body;

  if (!sku || !quantity || !location) {
    return res.status(400).json(errorResponse('sku, quantity, and location are required', 'VALIDATION_ERROR'));
  }
  if (typeof quantity !== 'number' || quantity <= 0) {
    return res.status(400).json(errorResponse('"quantity" must be a positive number', 'VALIDATION_ERROR'));
  }

  const result = inboundService.createInboundReceipt({ sku, quantity, location });

  if (!result.ok) {
    return res.status(500).json(errorResponse(result.error.message));
  }

  return res.status(201).json(successResponse(result.value, { event: 'inbound.created.v1' }));
});

// ─── Inventory (read) ─────────────────────────────────────────────────────────

/**
 * GET /api/inventory
 * Returns current in-memory stock snapshot.
 */
app.get('/api/inventory', (_req, res) => {
  const result = inventoryService.getStockSnapshot();
  res.json(successResponse(result.value));
});

// ─── Audit (read) ─────────────────────────────────────────────────────────────

/**
 * GET /api/audit
 * Returns the full in-memory audit trail.
 */
app.get('/api/audit', (_req, res) => {
  const result = auditService.getAuditLog();
  res.json(successResponse(result.value));
});

// ─── Bootstrap ───────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 4000;

// Start event consumers BEFORE accepting requests so no events are missed.
try {
  startWorker();
} catch (err) {
  console.error('[api-gateway] failed to start worker – aborting:', err.message);
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`[api-gateway] listening on http://localhost:${PORT}`);
});

module.exports = app;
