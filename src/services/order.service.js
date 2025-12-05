const pool = require('../db/pool');
const logger = require('../config/logger');
const orderQueue = require('../jobs/queue');

/**
 * Create a new order with transactional stock deduction
 * @param {number} userId - User ID
 * @param {Array} items - Order items [{product_id, quantity}]
 * @param {string} userEmail - User email for job queue
 * @returns {Object} Created order with items
 */
const createOrder = async (userId, items, userEmail) => {
  // Use transaction for atomic operations
  return await pool.transaction(async (client) => {
    // Extract product IDs
    const productIds = items.map((item) => item.product_id);

    // Lock products and fetch their data using SELECT ... FOR UPDATE
    const productsResult = await client.query(
      `SELECT id, name, price, stock FROM products 
       WHERE id = ANY($1::int[]) 
       FOR UPDATE`,
      [productIds]
    );

    const products = productsResult.rows;

    // Validate all products exist
    if (products.length !== productIds.length) {
      const foundIds = products.map((p) => p.id);
      const missingIds = productIds.filter((id) => !foundIds.includes(id));
      const error = new Error(
        `Products not found: ${missingIds.join(', ')}`
      );
      error.statusCode = 404;
      throw error;
    }

    // Create product map for easy lookup
    const productMap = {};
    products.forEach((product) => {
      productMap[product.id] = product;
    });

    // Validate stock availability and calculate total amount
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = productMap[item.product_id];

      if (product.stock < item.quantity) {
        const error = new Error(
          `Insufficient stock for product "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}`
        );
        error.statusCode = 400;
        throw error;
      }

      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        product_id: item.product_id,
        product_name: product.name,
        quantity: item.quantity,
        price_at_order: product.price,
        subtotal: itemTotal,
      });
    }

    // Insert order
    const orderResult = await client.query(
      'INSERT INTO orders (user_id, total_amount, status) VALUES ($1, $2, $3) RETURNING *',
      [userId, totalAmount, 'pending']
    );

    const order = orderResult.rows[0];

    // Insert order items
    for (const item of orderItems) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price_at_order) VALUES ($1, $2, $3, $4)',
        [order.id, item.product_id, item.quantity, item.price_at_order]
      );
    }

    // Deduct stock from products
    for (const item of items) {
      await client.query(
        'UPDATE products SET stock = stock - $1 WHERE id = $2',
        [item.quantity, item.product_id]
      );
    }

    logger.info(`Order created: ${order.id} for user ${userId}, total: $${totalAmount}`);

    // Add job to queue for invoice generation (outside transaction)
    // We'll do this after transaction commits
    const orderData = {
      ...order,
      items: orderItems,
    };

    // Queue job for background processing
    setImmediate(async () => {
      try {
        await orderQueue.add('process-order', {
          orderId: order.id,
          userEmail: userEmail,
          timestamp: Date.now(),
        });
        logger.info(`Background job queued for order ${order.id}`);
      } catch (error) {
        logger.error(`Failed to queue job for order ${order.id}:`, error);
      }
    });

    return orderData;
  });
};

/**
 * Get all orders for a specific user
 * @param {number} userId - User ID
 * @param {Object} filters - Query filters (page, limit, status)
 * @returns {Object} Orders and pagination info
 */
const getUserOrders = async (userId, filters = {}) => {
  const { page = 1, limit = 10, status } = filters;
  const offset = (page - 1) * limit;

  let query = 'SELECT * FROM orders WHERE user_id = $1';
  const params = [userId];
  let paramIndex = 2;

  if (status) {
    query += ` AND status = $${paramIndex}`;
    params.push(status);
    paramIndex++;
  }

  // Count total orders
  const countResult = await pool.query(
    query.replace('SELECT *', 'SELECT COUNT(*)'),
    params
  );
  const totalOrders = parseInt(countResult.rows[0].count, 10);

  // Add pagination
  query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(limit, offset);

  const result = await pool.query(query, params);

  return {
    orders: result.rows,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalOrders / limit),
      totalOrders,
      limit,
    },
  };
};

/**
 * Get order by ID with items
 * @param {number} orderId - Order ID
 * @param {number} userId - User ID (for authorization)
 * @returns {Object} Order with items
 */
const getOrderById = async (orderId, userId) => {
  // Fetch order
  const orderResult = await pool.query(
    'SELECT * FROM orders WHERE id = $1 AND user_id = $2',
    [orderId, userId]
  );

  if (orderResult.rows.length === 0) {
    const error = new Error('Order not found or access denied');
    error.statusCode = 404;
    throw error;
  }

  const order = orderResult.rows[0];

  // Fetch order items with product details
  const itemsResult = await pool.query(
    `SELECT 
      oi.id,
      oi.product_id,
      oi.quantity,
      oi.price_at_order,
      p.name as product_name,
      p.image_url as product_image
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = $1`,
    [orderId]
  );

  order.items = itemsResult.rows;

  return order;
};

/**
 * Get all orders (admin only)
 * @param {Object} filters - Query filters
 * @returns {Object} All orders with pagination
 */
const getAllOrders = async (filters = {}) => {
  const { page = 1, limit = 10, status } = filters;
  const offset = (page - 1) * limit;

  let query = 'SELECT o.*, u.name as user_name, u.email as user_email FROM orders o JOIN users u ON o.user_id = u.id WHERE 1=1';
  const params = [];
  let paramIndex = 1;

  if (status) {
    query += ` AND o.status = $${paramIndex}`;
    params.push(status);
    paramIndex++;
  }

  // Count total orders
  const countResult = await pool.query(
    query.replace('SELECT o.*, u.name as user_name, u.email as user_email', 'SELECT COUNT(*)'),
    params
  );
  const totalOrders = parseInt(countResult.rows[0].count, 10);

  // Add pagination
  query += ` ORDER BY o.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(limit, offset);

  const result = await pool.query(query, params);

  return {
    orders: result.rows,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalOrders / limit),
      totalOrders,
      limit,
    },
  };
};

module.exports = {
  createOrder,
  getUserOrders,
  getOrderById,
  getAllOrders,
};
