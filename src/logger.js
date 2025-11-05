const pino = require('pino');
const config = require('./config');
const logger = pino({ level: config.LOG_LEVEL, base: { service: config.SERVICE_NAME }});
module.exports = logger;
