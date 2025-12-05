const { z } = require('zod');

/**
 * Order Item Schema
 */
const orderItemSchema = z.object({
  product_id: z
    .number()
    .int('Product ID must be an integer')
    .positive('Product ID must be positive'),
  quantity: z
    .number()
    .int('Quantity must be an integer')
    .positive('Quantity must be positive')
    .max(1000, 'Quantity cannot exceed 1000'),
});

/**
 * Create Order Validation Schema
 */
const createOrderSchema = z.object({
  items: z
    .array(orderItemSchema)
    .min(1, 'Order must contain at least one item')
    .max(50, 'Order cannot contain more than 50 items')
    .refine(
      (items) => {
        // Check for duplicate product IDs
        const productIds = items.map((item) => item.product_id);
        return productIds.length === new Set(productIds).size;
      },
      {
        message: 'Order cannot contain duplicate products',
      }
    ),
});

/**
 * Order ID Parameter Validation Schema
 */
const orderIdSchema = z.object({
  id: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive('Invalid order ID')),
});

/**
 * Order Query Parameters Validation Schema
 */
const orderQuerySchema = z.object({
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
  status: z
    .enum(['pending', 'completed', 'cancelled'])
    .optional(),
});

module.exports = {
  createOrderSchema,
  orderIdSchema,
  orderQuerySchema,
};
