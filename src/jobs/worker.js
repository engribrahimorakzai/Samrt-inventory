const { Worker } = require('bullmq');
const fs = require('fs/promises');
const path = require('path');
const pool = require('../db/pool');
const logger = require('../config/logger');
const config = require('../config');

/**
 * BullMQ Worker for processing order jobs
 * Generates invoice JSON files for completed orders
 */
const worker = new Worker(
  'order-processing',
  async (job) => {
    const { orderId, userEmail, timestamp } = job.data;

    logger.info(`Starting job ${job.id}: Processing order ${orderId} for ${userEmail}`);

    try {
      // Fetch complete order details with items
      const orderResult = await pool.query(
        `SELECT 
          o.id,
          o.user_id,
          o.total_amount,
          o.status,
          o.created_at,
          json_agg(
            json_build_object(
              'product_id', oi.product_id,
              'product_name', p.name,
              'quantity', oi.quantity,
              'price_at_order', oi.price_at_order,
              'subtotal', (oi.quantity * oi.price_at_order)
            )
          ) as items
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        JOIN products p ON oi.product_id = p.id
        WHERE o.id = $1
        GROUP BY o.id`,
        [orderId]
      );

      if (orderResult.rows.length === 0) {
        throw new Error(`Order ${orderId} not found`);
      }

      const order = orderResult.rows[0];

      // Generate invoice object
      const invoice = {
        invoiceNumber: `INV-${orderId.toString().padStart(8, '0')}`,
        orderId: order.id,
        orderDate: order.created_at,
        customerEmail: userEmail,
        status: order.status,
        items: order.items,
        subtotal: parseFloat(order.total_amount),
        tax: parseFloat((order.total_amount * 0.1).toFixed(2)), // 10% tax
        totalAmount: parseFloat((order.total_amount * 1.1).toFixed(2)),
        generatedAt: new Date().toISOString(),
        processedAt: new Date(timestamp).toISOString(),
        processingTime: Date.now() - timestamp,
      };

      // Ensure invoices directory exists
      const invoicesDir = path.join(__dirname, '../invoices');
      try {
        await fs.access(invoicesDir);
      } catch {
        await fs.mkdir(invoicesDir, { recursive: true });
      }

      // Save invoice to file
      const invoicePath = path.join(invoicesDir, `order_${orderId}.json`);
      await fs.writeFile(
        invoicePath,
        JSON.stringify(invoice, null, 2),
        'utf-8'
      );

      logger.info(
        `Invoice generated successfully for order ${orderId} at ${invoicePath}`
      );

      // Optionally update order status to 'completed' or add invoice_generated flag
      // await pool.query('UPDATE orders SET status = $1 WHERE id = $2', ['completed', orderId]);

      return {
        success: true,
        orderId,
        invoicePath,
        invoiceNumber: invoice.invoiceNumber,
        processingTime: invoice.processingTime,
      };
    } catch (error) {
      logger.error(`Error processing order ${orderId}:`, error);
      throw error; // Re-throw to mark job as failed
    }
  },
  {
    connection: {
      host: config.redis.host,
      port: config.redis.port,
    },
    concurrency: 5, // Process up to 5 jobs concurrently
    limiter: {
      max: 10, // Maximum 10 jobs
      duration: 1000, // per second
    },
  }
);

// Worker event listeners
worker.on('completed', (job, returnValue) => {
  logger.info(`Job ${job.id} completed:`, returnValue);
});

worker.on('failed', (job, error) => {
  logger.error(`Job ${job?.id} failed:`, {
    error: error.message,
    stack: error.stack,
    data: job?.data,
  });
});

worker.on('error', (error) => {
  logger.error('Worker error:', error);
});

worker.on('ready', () => {
  logger.info('Worker is ready and waiting for jobs');
});

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received. Closing worker gracefully...`);
  
  await worker.close();
  
  logger.info('Worker closed successfully');
  process.exit(0);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

logger.info('Order processing worker started successfully');

module.exports = worker;
