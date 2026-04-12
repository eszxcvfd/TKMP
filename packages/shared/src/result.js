/**
 * Result helper – wraps a success value or an error without throwing.
 *
 * Pattern inspired by functional-error-handling idioms.
 * Usage:
 *   const r = ok({ id: '1' });
 *   if (r.ok) console.log(r.value);
 *   else console.error(r.error.message);
 */

function ok(value) {
  return { ok: true, value };
}

function fail(error) {
  return { ok: false, error: error instanceof Error ? error : new Error(String(error)) };
}

module.exports = { ok, fail };
