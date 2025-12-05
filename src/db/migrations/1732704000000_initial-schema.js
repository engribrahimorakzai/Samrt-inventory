/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = (pgm) => {
  // Create users table
  pgm.createTable('users', {
    id: 'id',
    name: {
      type: 'varchar(255)',
      notNull: true,
    },
    email: {
      type: 'varchar(255)',
      notNull: true,
      unique: true,
    },
    password: {
      type: 'text',
      notNull: true,
    },
    role: {
      type: 'varchar(50)',
      notNull: true,
      default: 'user',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
  });

  // Create index on email for faster lookups
  pgm.createIndex('users', 'email');

  // Create products table
  pgm.createTable('products', {
    id: 'id',
    name: {
      type: 'varchar(255)',
      notNull: true,
    },
    description: {
      type: 'text',
    },
    price: {
      type: 'decimal(10,2)',
      notNull: true,
    },
    stock: {
      type: 'integer',
      notNull: true,
      default: 0,
    },
    image_url: {
      type: 'text',
    },
    cloudinary_id: {
      type: 'varchar(255)',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
  });

  // Create index on product name for search functionality
  pgm.createIndex('products', 'name');

  // Create orders table
  pgm.createTable('orders', {
    id: 'id',
    user_id: {
      type: 'integer',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
    total_amount: {
      type: 'decimal(10,2)',
      notNull: true,
    },
    status: {
      type: 'varchar(50)',
      notNull: true,
      default: 'pending',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
  });

  // Create index on user_id for faster user order lookups
  pgm.createIndex('orders', 'user_id');

  // Create order_items table
  pgm.createTable('order_items', {
    id: 'id',
    order_id: {
      type: 'integer',
      notNull: true,
      references: 'orders(id)',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: 'integer',
      notNull: true,
      references: 'products(id)',
      onDelete: 'RESTRICT',
    },
    quantity: {
      type: 'integer',
      notNull: true,
    },
    price_at_order: {
      type: 'decimal(10,2)',
      notNull: true,
    },
  });

  // Create indexes for order_items
  pgm.createIndex('order_items', 'order_id');
  pgm.createIndex('order_items', 'product_id');

  // Create audit_log table
  pgm.createTable('audit_log', {
    id: 'id',
    user_id: {
      type: 'integer',
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
    action: {
      type: 'varchar(50)',
      notNull: true,
    },
    resource: {
      type: 'varchar(100)',
      notNull: true,
    },
    payload: {
      type: 'jsonb',
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('NOW()'),
    },
  });

  // Create index on created_at for audit log queries
  pgm.createIndex('audit_log', 'created_at');
  pgm.createIndex('audit_log', 'user_id');

  // Create trigger function to update updated_at timestamp
  pgm.createFunction(
    'update_updated_at_column',
    [],
    {
      returns: 'trigger',
      language: 'plpgsql',
      replace: true,
    },
    `
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    `
  );

  // Create trigger for products table
  pgm.createTrigger('products', 'update_products_updated_at', {
    when: 'BEFORE',
    operation: 'UPDATE',
    function: 'update_updated_at_column',
    level: 'ROW',
  });
};

exports.down = (pgm) => {
  // Drop tables in reverse order due to foreign key constraints
  pgm.dropTable('audit_log');
  pgm.dropTable('order_items');
  pgm.dropTable('orders');
  pgm.dropTable('products');
  pgm.dropTable('users');

  // Drop trigger and function
  pgm.dropTrigger('products', 'update_products_updated_at');
  pgm.dropFunction('update_updated_at_column', []);
};
