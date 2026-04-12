/**
 * event-bus – in-memory publish/subscribe abstraction.
 *
 * This module wraps Node's EventEmitter to provide a transport-agnostic
 * publish/subscribe interface. Swapping to QStash, Redis Streams, or any
 * real message broker only requires replacing this adapter while keeping
 * every caller unchanged.
 */
const { EventEmitter } = require('events');

// Singleton emitter shared across the process (local-dev adapter).
const emitter = new EventEmitter();
// Each event can have multiple independent consumers (fan-out). Set a generous
// ceiling so Node doesn't warn when many services subscribe to the same event.
const MAX_LISTENERS_PER_EVENT = 50;
emitter.setMaxListeners(MAX_LISTENERS_PER_EVENT);

/**
 * Publish an event to all registered subscribers.
 * @param {string} eventName - e.g. "inbound.created.v1"
 * @param {object} payload - arbitrary event payload
 */
function publish(eventName, payload) {
  emitter.emit(eventName, payload);
}

/**
 * Subscribe to an event.
 * @param {string} eventName
 * @param {(payload: object) => void} handler
 */
function subscribe(eventName, handler) {
  emitter.on(eventName, handler);
}

/**
 * Remove a specific handler (useful in tests).
 */
function unsubscribe(eventName, handler) {
  emitter.off(eventName, handler);
}

module.exports = { publish, subscribe, unsubscribe };
