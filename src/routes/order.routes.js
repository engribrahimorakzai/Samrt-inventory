const express = require('express');
const orderController = require('../controllers/order.controller');
const authenticate = require('../middlewares/auth');
const checkRole = require('../middlewares/roleCheck');
const validate = require('../middlewares/validate');
const {
  createOrderSchema,
  orderIdSchema,
  orderQuerySchema,
} = require('../validators/order.validator');

const router = express.Router();

/**
 * @route   POST /orders
 * @desc    Create a new order
 * @access  Private (User)
 */
router.post(
  '/',
  authenticate,
  validate(createOrderSchema),
  orderController.createOrder
);

/**
 * @route   GET /orders/my
 * @desc    Get current user's orders
 * @access  Private (User)
 */
router.get(
  '/my',
  authenticate,
  validate(orderQuerySchema, 'query'),
  orderController.getMyOrders
);

/**
 * @route   GET /orders/:id
 * @desc    Get order by ID (user can only view their own orders)
 * @access  Private (User)
 */
router.get(
  '/:id',
  authenticate,
  validate(orderIdSchema, 'params'),
  orderController.getOrderById
);

/**
 * @route   GET /orders
 * @desc    Get all orders (admin only)
 * @access  Private (Admin only)
 */
router.get(
  '/',
  authenticate,
  checkRole('admin'),
  validate(orderQuerySchema, 'query'),
  orderController.getAllOrders
);

module.exports = router;
