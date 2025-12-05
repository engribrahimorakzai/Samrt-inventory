const { Queue } = require('bullmq');
const config = require('../config/index');
const logger = require('../config/logger');

/**
 * BullMQ Queue for order processing
 * Handles background jobs for invoice generation
 * OPTIONAL - works without Redis
 */

const REDIS_ENABLED = process.env.REDIS_ENABLED === 'true';
let orderQueue = null;

if (REDIS_ENABLED) {
  orderQueue = new Queue('order-processing', {
    connection: {
      host: config.redis.host,
      port: config.redis.port,
    },
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: {
        age: 24 * 3600,
        count: 1000,
      },
      removeOnFail: {
        age: 7 * 24 * 3600,
      },
    },
  });

  // Event listeners for queue
  orderQueue.on('error', (error) => {
    logger.error('Queue error:', error);
  });

  orderQueue.on('waiting', (jobId) => {
    logger.debug(`Job ${jobId} is waiting`);
  });

  orderQueue.on('active', (job) => {
    logger.info(`Job ${job.id} is now active`);
  });

  orderQueue.on('completed', (job) => {
    logger.info(`Job ${job.id} completed successfully`);
  });

  orderQueue.on('failed', (job, error) => {
    logger.error(`Job ${job.id} failed with error: ${error.message}`);
  });

  logger.info('Order processing queue initialized');
} else {
  logger.info('Queue disabled - Redis not enabled');
}

// Export mock queue if Redis not available
module.exports = orderQueue || {
  add: async () => ({ id: 'mock-job' }),
  getJob: async () => null,
};
