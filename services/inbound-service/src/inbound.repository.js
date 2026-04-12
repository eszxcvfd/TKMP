/**
 * In-memory repository for inbound receipts.
 *
 * Replace the Map with a Prisma/Postgres adapter in production:
 *   const { db } = require('@warehouse/database');
 *   await db.inboundReceipt.create({ data: receipt });
 */
const store = new Map();

function save(receipt) {
  store.set(receipt.id, receipt);
  return receipt;
}

function findById(id) {
  return store.get(id) || null;
}

function findAll() {
  return Array.from(store.values());
}

module.exports = { save, findById, findAll };
