/**
 * In-memory stock ledger.
 *
 * Key: "<sku>:<location>", value: { sku, location, quantity }
 * Replace with Prisma in production.
 */
const stock = new Map();

function getStock(sku, location) {
  return stock.get(`${sku}:${location}`) || { sku, location, quantity: 0 };
}

function updateStock(sku, location, delta) {
  const key = `${sku}:${location}`;
  const current = stock.get(key) || { sku, location, quantity: 0 };
  const updated = { ...current, quantity: current.quantity + delta, updatedAt: new Date().toISOString() };
  stock.set(key, updated);
  return updated;
}

function findAll() {
  return Array.from(stock.values());
}

module.exports = { getStock, updateStock, findAll };
