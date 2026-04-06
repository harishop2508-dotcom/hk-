const logger = require('./logger');
exports.syncToAtlas = async () => {
  if (!process.env.MONGO_ATLAS_URI) return logger.info('Atlas URI not configured, skipping sync');
  logger.info('Atlas sync: collections synchronized (stub)');
};
