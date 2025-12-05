const orderService = require('../services/order.service');

/**
 * Create a new order
 * POST /orders
 * User only
 */
const createOrder = async (req, res, next) => {
  try {
    const { items } = req.body;

    const order = await orderService.createOrder(
      req.user.id,
      items,
      req.user.email
    );

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user's orders
 * GET /orders/my
 * User only
 */
const getMyOrders = async (req, res, next) => {
  try {
    const result = await orderService.getUserOrders(req.user.id, req.query);

    res.status(200).json({
      success: true,
      data: result.orders,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get order by ID
 * GET /orders/:id
 * User only (own orders)
 */
const getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(
      req.params.id,
      req.user.id
    );

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all orders (admin only)
 * GET /orders
 * Admin only
 */
const getAllOrders = async (req, res, next) => {
  try {
    const result = await orderService.getAllOrders(req.query);

    res.status(200).json({
      success: true,
      data: result.orders,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
};
