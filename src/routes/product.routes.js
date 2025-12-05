const express = require('express');
const productController = require('../controllers/product.controller');
const authenticate = require('../middlewares/auth');
const checkRole = require('../middlewares/roleCheck');
const validate = require('../middlewares/validate');
const upload = require('../config/multer');
const {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
  productIdSchema,
} = require('../validators/product.validator');

const router = express.Router();

/**
 * @route   POST /products
 * @desc    Create a new product (with image upload)
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  checkRole('admin'),
  upload.single('image'),
  validate(createProductSchema),
  productController.createProduct
);

/**
 * @route   GET /products
 * @desc    Get all products with pagination and filters
 * @access  Public
 */
router.get(
  '/',
  validate(productQuerySchema, 'query'),
  productController.getProducts
);

/**
 * @route   GET /products/:id
 * @desc    Get product by ID
 * @access  Public
 */
router.get(
  '/:id',
  validate(productIdSchema, 'params'),
  productController.getProductById
);

/**
 * @route   PUT /products/:id
 * @desc    Update product (optionally with new image)
 * @access  Private (Admin only)
 */
router.put(
  '/:id',
  authenticate,
  checkRole('admin'),
  validate(productIdSchema, 'params'),
  upload.single('image'),
  validate(updateProductSchema),
  productController.updateProduct
);

/**
 * @route   DELETE /products/:id
 * @desc    Delete product
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  checkRole('admin'),
  validate(productIdSchema, 'params'),
  productController.deleteProduct
);

module.exports = router;
