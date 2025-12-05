const logger = require('../config/logger');

/**
 * Global Error Handler Middleware
 * Catches all errors and sends appropriate response
 * Must be placed after all routes
 */
const errorHandler = (err, req, res, next) => {
  // Log error details
  logger.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    body: req.body,
    user: req.user?.email || 'Unauthenticated',
  });

  // Multer file upload errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File size too large. Maximum size is 2MB.',
      });
    }
    return res.status(400).json({
      success: false,
      error: `File upload error: ${err.message}`,
    });
  }

  // File type validation error
  if (err.message && err.message.includes('Invalid file type')) {
    return res.status(400).json({
      success: false,
      error: err.message,
    });
  }

  // Database errors
  if (err.code) {
    switch (err.code) {
      case '23505': // Unique violation
        return res.status(409).json({
          success: false,
          error: 'Resource already exists. Duplicate entry detected.',
        });
      case '23503': // Foreign key violation
        return res.status(400).json({
          success: false,
          error: 'Referenced resource does not exist.',
        });
      case '23502': // Not null violation
        return res.status(400).json({
          success: false,
          error: 'Required field is missing.',
        });
      case '22P02': // Invalid text representation
        return res.status(400).json({
          success: false,
          error: 'Invalid data format provided.',
        });
      case '42P01': // Undefined table
        return res.status(500).json({
          success: false,
          error: 'Database configuration error.',
        });
    }
  }

  // JWT errors (if not caught by auth middleware)
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: 'Invalid authentication token.',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: 'Authentication token has expired.',
    });
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: err.message,
    });
  }

  // Custom application errors
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
    });
  }

  // Default error response
  return res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'An unexpected error occurred. Please try again later.'
      : err.message,
  });
};

/**
 * 404 Not Found Handler
 * Catches all requests that don't match any route
 */
const notFoundHandler = (req, res) => {
  logger.warn(`404 - Route not found: ${req.method} ${req.originalUrl}`);
  
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.originalUrl,
  });
};

module.exports = {
  errorHandler,
  notFoundHandler,
};
