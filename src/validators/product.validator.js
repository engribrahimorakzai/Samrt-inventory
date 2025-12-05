const { z } = require('zod');

/**
 * Create Product Validation Schema (for multipart/form-data)
 */
const createProductSchema = z.object({
  name: z
    .string()
    .min(3, 'Product name must be at least 3 characters')
    .max(255, 'Product name must not exceed 255 characters')
    .trim(),
  description: z
    .string()
    .max(2000, 'Description must not exceed 2000 characters')
    .trim()
    .optional(),
  price: z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().positive('Price must be a positive number')),
  stock: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(
      z
        .number()
        .int('Stock must be an integer')
        .nonnegative('Stock cannot be negative')
    ),
});

/**
 * Update Product Validation Schema
 * All fields are optional for partial updates
 */
const updateProductSchema = z.object({
  name: z
    .string()
    .min(3, 'Product name must be at least 3 characters')
    .max(255, 'Product name must not exceed 255 characters')
    .trim()
    .optional(),
  description: z
    .string()
    .max(2000, 'Description must not exceed 2000 characters')
    .trim()
    .optional(),
  price: z
    .union([
      z.string().transform((val) => parseFloat(val)),
      z.number(),
    ])
    .pipe(z.number().positive('Price must be a positive number'))
    .optional(),
  stock: z
    .union([
      z.string().transform((val) => parseInt(val, 10)),
      z.number(),
    ])
    .pipe(
      z
        .number()
        .int('Stock must be an integer')
        .nonnegative('Stock cannot be negative')
    )
    .optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided for update'
);

/**
 * Product Query Parameters Validation Schema
 */
const productQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .default('1')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive()),
  limit: z
    .string()
    .optional()
    .default('10')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive().max(100, 'Limit cannot exceed 100')),
  minPrice: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined))
    .pipe(z.number().nonnegative().optional()),
  maxPrice: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined))
    .pipe(z.number().positive().optional()),
  search: z
    .string()
    .max(255, 'Search query must not exceed 255 characters')
    .trim()
    .optional(),
});

/**
 * Product ID Parameter Validation Schema
 */
const productIdSchema = z.object({
  id: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive('Invalid product ID')),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
  productIdSchema,
};
