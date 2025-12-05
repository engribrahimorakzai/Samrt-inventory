const app = require('./app');
const config = require('./config');
const logger = require('./config/logger');

/**
 * Server Configuration
 */
const PORT = config.port;
const NODE_ENV = config.nodeEnv;

/**
 * Start Server
 */
const server = app.listen(PORT, () => {
  logger.info('='.repeat(50));
  logger.info(`🚀 Server started successfully`);
  logger.info(`📝 Environment: ${NODE_ENV}`);
  logger.info(`🌐 Port: ${PORT}`);
  logger.info(`🔗 Base URL: http://localhost:${PORT}`);
  logger.info(`📚 API Docs: http://localhost:${PORT}/api`);
  logger.info('='.repeat(50));
});

/**
 * Graceful Shutdown Handler
 */
const gracefulShutdown = (signal) => {
  logger.info(`\n${signal} received. Starting graceful shutdown...`);

  server.close(() => {
    logger.info('HTTP server closed');

    // Close database connections
    const pool = require('./db/pool');
    pool.end(() => {
      logger.info('Database connections closed');
    });

    // Close Redis connection (if available)
    const redis = require('./config/redis');
    if (redis && redis.quit && typeof redis.quit === 'function') {
      redis.quit().then(() => {
        logger.info('Redis connection closed');
      }).catch(() => {
        // Redis not connected, ignore
      });
    }

    logger.info('Graceful shutdown completed');
    process.exit(0);
  });

  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 30000);
};

/**
 * Process Event Handlers
 */
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Optional: Trigger graceful shutdown
  // gracefulShutdown('UNHANDLED_REJECTION');
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  // Graceful shutdown on uncaught exception
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

module.exports = server;
