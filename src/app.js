const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config');
const logger = require('./config/logger');
const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');

/**
 * Create Express application
 */
const app = express();

/**
 * Security Middleware
 */
app.use(helmet()); // Set security headers
app.use(
  cors({
    origin: config.cors.origin,
    credentials: config.cors.credentials,
  })
);

/**
 * Body Parser Middleware
 */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/**
 * HTTP Request Logger
 */
if (config.nodeEnv === 'development') {
  app.use(morgan('dev'));
} else {
  // Custom morgan format for production (logs to Winston)
  app.use(
    morgan('combined', {
      stream: {
        write: (message) => logger.info(message.trim()),
      },
    })
  );
}

/**
 * API Routes
 */
app.use('/api', routes);

/**
 * Welcome Route
 */
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Inventory Platform API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      products: '/api/products',
      orders: '/api/orders',
    },
  });
});

/**
 * 404 Handler - Must be after all routes
 */
app.use(notFoundHandler);

/**
 * Global Error Handler - Must be last
 */
app.use(errorHandler);

module.exports = app;
