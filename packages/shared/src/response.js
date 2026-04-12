/**
 * Standard HTTP response envelopes.
 *
 * Keeps response shape consistent across all API endpoints so clients
 * can rely on a predictable structure.
 */

function successResponse(data, meta = {}) {
  return { success: true, data, meta };
}

function errorResponse(message, code = 'ERROR', details = null) {
  return { success: false, error: { message, code, details } };
}

module.exports = { successResponse, errorResponse };
