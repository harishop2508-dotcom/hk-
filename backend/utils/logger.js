const winston = require('winston');
const { combine, timestamp, printf, colorize } = winston.format;
const fmt = printf(({ level, message, timestamp: ts }) => `${ts} [${level.toUpperCase()}] ${message}`);
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), fmt),
  transports: [
    new winston.transports.Console({ format: combine(colorize(), fmt) }),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});
module.exports = logger;
