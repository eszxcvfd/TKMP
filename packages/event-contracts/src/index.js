const { EVENTS } = require('./events');
const validators = require('./validators');

module.exports = { EVENTS, ...validators };
