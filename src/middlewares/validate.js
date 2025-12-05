const logger = require('../config/logger');

/**
 * Validation Middleware Factory
 * Creates middleware to validate request data using Zod schemas
 * 
 * @param {Object} schema - Zod validation schema
 * @param {string} source - Where to validate ('body', 'query', 'params')
 * @returns {Function} Express middleware function
 */
const validate = (schema, source = 'body') => {
  return async (req, res, next) => {
    try {
      // Get data from the specified source
      const dataToValidate = req[source];

      // Parse and validate data with Zod schema
      const validatedData = await schema.parseAsync(dataToValidate);

      // Replace request data with validated/transformed data
      req[source] = validatedData;

      next();
    } catch (error) {
      // Handle Zod validation errors
      if (error.name === 'ZodError') {
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        logger.warn('Validation failed:', { errors, source });

        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: errors,
        });
      }

      // Handle other errors
      logger.error('Validation middleware error:', error);
      return res.status(500).json({
        success: false,
        error: 'An error occurred during validation',
      });
    }
  };
};

module.exports = validate;
