const logger = require('../config/logger');

/**
 * Role-based Authorization Middleware
 * Checks if authenticated user has required role(s)
 * Must be used after authenticate middleware
 * 
 * @param {...string} roles - Allowed roles (e.g., 'admin', 'user')
 * @returns {Function} Express middleware function
 */
const checkRole = (...roles) => {
  return (req, res, next) => {
    // Ensure user is authenticated first
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.',
      });
    }

    // Check if user's role is in the allowed roles list
    if (!roles.includes(req.user.role)) {
      logger.warn(
        `Access denied for user ${req.user.email} with role ${req.user.role}. Required roles: ${roles.join(', ')}`
      );
      
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Insufficient permissions to access this resource.',
      });
    }

    logger.debug(
      `User ${req.user.email} with role ${req.user.role} authorized successfully`
    );
    next();
  };
};

module.exports = checkRole;
