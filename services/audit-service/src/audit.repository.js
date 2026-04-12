/**
 * In-memory audit log.
 *
 * Replace with append-only Postgres table in production.
 */
const logs = [];

function append(entry) {
  logs.push(entry);
  return entry;
}

function findAll() {
  return [...logs];
}

module.exports = { append, findAll };
