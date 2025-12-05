const { createClient } = require('redis');
const config = require('./index');
const logger = require('./logger');

// Redis is OPTIONAL - app works without it
let redis = null;
let redisConnected = false;

// Only try to connect if REDIS_ENABLED is true in .env
const REDIS_ENABLED = process.env.REDIS_ENABLED === 'true';

if (REDIS_ENABLED) {
  // Create Redis client
  redis = createClient({
    socket: {
      host: config.redis.host,
      port: config.redis.port,
    },
  });

  // Error handling
  redis.on('error', (err) => {
    if (redisConnected) {
      logger.error('Redis Client Error:', err);
    }
  });

  redis.on('connect', () => {
    redisConnected = true;
    logger.info('Redis client connected');
  });

  redis.on('ready', () => {
    logger.info('Redis client ready');
  });

  // Connect to Redis
  (async () => {
    try {
      await redis.connect();
    } catch (error) {
      logger.warn('Redis not available - caching disabled');
    }
  })();
} else {
  logger.info('Redis disabled - running without caching');
}

// Export mock redis if not connected
module.exports = redis || {
  get: async () => null,
  set: async () => null,
  del: async () => null,
  setEx: async () => null,
  isOpen: false,
};
