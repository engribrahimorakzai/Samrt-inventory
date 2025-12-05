const pool = require('../db/pool');
const redis = require('../config/redis');
const cloudinary = require('../config/cloudinary');
const logger = require('../config/logger');

// Cache key prefix for products
const CACHE_PREFIX = 'products:';
const CACHE_TTL = 3600; // 1 hour

/**
 * Create a new product
 * @param {Object} productData - Product data
 * @param {Object} file - Uploaded image file (from Cloudinary)
 * @param {number} userId - User ID (for audit log)
 * @returns {Object} Created product
 */
const createProduct = async (productData, file, userId) => {
  const { name, description, price, stock } = productData;

  // Insert product with image data from Cloudinary
  const result = await pool.query(
    `INSERT INTO products (name, description, price, stock, image_url, cloudinary_id) 
     VALUES ($1, $2, $3, $4, $5, $6) 
     RETURNING *`,
    [
      name,
      description || null,
      price,
      stock,
      file?.path || null,
      file?.filename || null,
    ]
  );

  const product = result.rows[0];

  // Log to audit table
  await pool.query(
    'INSERT INTO audit_log (user_id, action, resource, payload) VALUES ($1, $2, $3, $4)',
    [userId, 'CREATE', 'product', JSON.stringify({ productId: product.id, name })]
  );

  // Invalidate product list cache
  await invalidateProductCache();

  logger.info(`Product created: ${product.id} by user ${userId}`);

  return product;
};

/**
 * Get paginated products with filters
 * @param {Object} filters - Query filters (page, limit, minPrice, maxPrice, search)
 * @returns {Object} Products and pagination info
 */
const getProducts = async (filters) => {
  const { page = 1, limit = 10, minPrice, maxPrice, search } = filters;
  const offset = (page - 1) * limit;

  // Generate cache key based on filters
  const cacheKey = `${CACHE_PREFIX}list:${JSON.stringify(filters)}`;

  try {
    // Check cache first
    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      logger.debug('Returning products from cache');
      return JSON.parse(cachedData);
    }
  } catch (error) {
    logger.warn('Redis cache read failed:', error.message);
  }

  // Build query dynamically
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  let paramIndex = 1;

  if (minPrice !== undefined) {
    query += ` AND price >= $${paramIndex}`;
    params.push(minPrice);
    paramIndex++;
  }

  if (maxPrice !== undefined) {
    query += ` AND price <= $${paramIndex}`;
    params.push(maxPrice);
    paramIndex++;
  }

  if (search) {
    query += ` AND (name ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  // Count total products matching filters
  const countResult = await pool.query(
    query.replace('SELECT *', 'SELECT COUNT(*)'),
    params
  );
  const totalProducts = parseInt(countResult.rows[0].count, 10);

  // Add pagination
  query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(limit, offset);

  // Fetch products
  const result = await pool.query(query, params);

  const response = {
    products: result.rows,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalProducts / limit),
      totalProducts,
      limit,
    },
  };

  // Cache the result
  try {
    await redis.setEx(cacheKey, CACHE_TTL, JSON.stringify(response));
  } catch (error) {
    logger.warn('Redis cache write failed:', error.message);
  }

  return response;
};

/**
 * Get product by ID
 * @param {number} productId - Product ID
 * @returns {Object} Product data
 */
const getProductById = async (productId) => {
  const result = await pool.query('SELECT * FROM products WHERE id = $1', [
    productId,
  ]);

  if (result.rows.length === 0) {
    const error = new Error('Product not found');
    error.statusCode = 404;
    throw error;
  }

  return result.rows[0];
};

/**
 * Update product
 * @param {number} productId - Product ID
 * @param {Object} updateData - Fields to update
 * @param {Object} file - New uploaded image file (optional)
 * @param {number} userId - User ID (for audit log)
 * @returns {Object} Updated product
 */
const updateProduct = async (productId, updateData, file, userId) => {
  // Get existing product
  const existingProduct = await getProductById(productId);

  // If new image uploaded, delete old image from Cloudinary
  if (file && existingProduct.cloudinary_id) {
    try {
      await cloudinary.uploader.destroy(existingProduct.cloudinary_id);
      logger.info(`Deleted old image from Cloudinary: ${existingProduct.cloudinary_id}`);
    } catch (error) {
      logger.error('Failed to delete old image from Cloudinary:', error);
    }
  }

  // Build update query dynamically
  const fields = [];
  const values = [];
  let paramIndex = 1;

  Object.keys(updateData).forEach((key) => {
    if (updateData[key] !== undefined) {
      fields.push(`${key} = $${paramIndex}`);
      values.push(updateData[key]);
      paramIndex++;
    }
  });

  // Add image data if new file uploaded
  if (file) {
    fields.push(`image_url = $${paramIndex}`);
    values.push(file.path);
    paramIndex++;

    fields.push(`cloudinary_id = $${paramIndex}`);
    values.push(file.filename);
    paramIndex++;
  }

  fields.push(`updated_at = NOW()`);
  values.push(productId);

  const query = `UPDATE products SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;

  const result = await pool.query(query, values);
  const updatedProduct = result.rows[0];

  // Log to audit table
  await pool.query(
    'INSERT INTO audit_log (user_id, action, resource, payload) VALUES ($1, $2, $3, $4)',
    [userId, 'UPDATE', 'product', JSON.stringify({ productId, changes: updateData })]
  );

  // Invalidate cache
  await invalidateProductCache();

  logger.info(`Product updated: ${productId} by user ${userId}`);

  return updatedProduct;
};

/**
 * Delete product
 * @param {number} productId - Product ID
 * @param {number} userId - User ID (for audit log)
 */
const deleteProduct = async (productId, userId) => {
  // Get product data
  const product = await getProductById(productId);

  // Check if product is in any order
  const orderCheck = await pool.query(
    'SELECT COUNT(*) FROM order_items WHERE product_id = $1',
    [productId]
  );

  if (parseInt(orderCheck.rows[0].count, 10) > 0) {
    const error = new Error(
      'Cannot delete product that is part of existing orders'
    );
    error.statusCode = 400;
    throw error;
  }

  // Delete image from Cloudinary
  if (product.cloudinary_id) {
    try {
      await cloudinary.uploader.destroy(product.cloudinary_id);
      logger.info(`Deleted image from Cloudinary: ${product.cloudinary_id}`);
    } catch (error) {
      logger.error('Failed to delete image from Cloudinary:', error);
    }
  }

  // Delete product from database
  await pool.query('DELETE FROM products WHERE id = $1', [productId]);

  // Log to audit table
  await pool.query(
    'INSERT INTO audit_log (user_id, action, resource, payload) VALUES ($1, $2, $3, $4)',
    [userId, 'DELETE', 'product', JSON.stringify({ productId, name: product.name })]
  );

  // Invalidate cache
  await invalidateProductCache();

  logger.info(`Product deleted: ${productId} by user ${userId}`);
};

/**
 * Invalidate all product caches
 */
const invalidateProductCache = async () => {
  try {
    const keys = await redis.keys(`${CACHE_PREFIX}*`);
    if (keys.length > 0) {
      await redis.del(keys);
      logger.debug(`Invalidated ${keys.length} product cache keys`);
    }
  } catch (error) {
    logger.warn('Failed to invalidate product cache:', error.message);
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
