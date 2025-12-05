# 🏗️ Inventory Platform - REST API

A production-ready REST API for inventory management built with Node.js, Express, PostgreSQL, Redis, and BullMQ. Features include JWT authentication, role-based access control, image upload to Cloudinary, Redis caching, and background job processing for invoice generation.

---

## 📦 Features

- **Authentication System**: User registration and login with JWT tokens
- **Role-Based Access Control**: Admin and user roles with protected routes
- **Product Management**: Full CRUD operations with image upload to Cloudinary
- **Order Processing**: Transactional order placement with stock locking
- **Redis Caching**: Intelligent caching with automatic invalidation
- **Background Jobs**: BullMQ worker for invoice generation
- **Security**: Helmet, CORS, rate limiting on sensitive endpoints
- **Validation**: Zod schemas for all inputs
- **Logging**: Winston for comprehensive application logging
- **Error Handling**: Global error handler with detailed responses

---

## 🛠️ Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Cache**: Redis
- **Queue**: BullMQ
- **Image Storage**: Cloudinary
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs
- **Validation**: Zod
- **File Upload**: Multer + Cloudinary Storage
- **Logging**: Winston
- **Security**: Helmet, CORS, express-rate-limit

---

## 📁 Project Structure

```
inventory-platform/
├── src/
│   ├── config/
│   │   ├── index.js              # Environment configuration
│   │   ├── redis.js              # Redis client setup
│   │   ├── logger.js             # Winston logger
│   │   ├── cloudinary.js         # Cloudinary config
│   │   └── multer.js             # Multer + Cloudinary storage
│   ├── db/
│   │   ├── pool.js               # PostgreSQL connection pool
│   │   └── migrations/           # Database migration files
│   ├── middlewares/
│   │   ├── auth.js               # JWT authentication
│   │   ├── roleCheck.js          # Role-based authorization
│   │   ├── validate.js           # Zod validation
│   │   └── errorHandler.js       # Global error handler
│   ├── validators/
│   │   ├── auth.validator.js     # Auth validation schemas
│   │   ├── product.validator.js  # Product validation schemas
│   │   └── order.validator.js    # Order validation schemas
│   ├── services/
│   │   ├── auth.service.js       # Auth business logic
│   │   ├── product.service.js    # Product business logic
│   │   └── order.service.js      # Order business logic
│   ├── controllers/
│   │   ├── auth.controller.js    # Auth request handlers
│   │   ├── product.controller.js # Product request handlers
│   │   └── order.controller.js   # Order request handlers
│   ├── routes/
│   │   ├── index.js              # Main router
│   │   ├── auth.routes.js        # Auth endpoints
│   │   ├── product.routes.js     # Product endpoints
│   │   └── order.routes.js       # Order endpoints
│   ├── jobs/
│   │   ├── queue.js              # BullMQ queue setup
│   │   └── worker.js             # Background worker
│   ├── invoices/                 # Generated invoice files
│   ├── app.js                    # Express app setup
│   └── server.js                 # Server entry point
├── logs/                         # Application logs
├── database.json                 # Migration configuration
├── .env                          # Environment variables (create from .env.example)
├── .env.example                  # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 12+
- Redis 6+
- Cloudinary account (for image storage)

### Installation

1. **Clone or navigate to the repository**:
   ```bash
   cd "C:\Users\User\Desktop\Smart inventory-platform"
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```

4. **Configure `.env` file**:
   - Update database credentials
   - Add JWT secret
   - Configure Redis connection
   - Add Cloudinary credentials

5. **Create PostgreSQL database**:
   ```sql
   CREATE DATABASE inventory_db;
   ```

6. **Run database migrations**:
   ```bash
   npm run migrate:up
   ```

7. **Start Redis server** (if not already running):
   ```bash
   redis-server
   ```

8. **Start the application**:
   ```bash
   # Development mode with auto-reload
   npm run dev

   # Production mode
   npm start
   ```

9. **Start the background worker** (in a separate terminal):
   ```bash
   # Development mode
   npm run worker:dev

   # Production mode
   npm run worker
   ```

The API will be available at `http://localhost:3000`

---

## 🔑 Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# Server
NODE_ENV=development
PORT=3000

# PostgreSQL Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_NAME=inventory_db

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRY=7d

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Cloudinary (Image Storage)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_FOLDER=inventory-products

# File Upload
MAX_FILE_SIZE=2097152

# Rate Limiting
LOGIN_RATE_LIMIT_WINDOW=15
LOGIN_RATE_LIMIT_MAX=5

# CORS
CLIENT_URL=http://localhost:3000
```

---

## 📚 API Endpoints

### Authentication

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/auth/register` | Register new user | Public |
| POST | `/api/auth/login` | Login user | Public |
| GET | `/api/auth/me` | Get current user | Private |

### Products

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/products` | Create product | Admin |
| GET | `/api/products` | Get all products (paginated) | Public |
| GET | `/api/products/:id` | Get product by ID | Public |
| PUT | `/api/products/:id` | Update product | Admin |
| DELETE | `/api/products/:id` | Delete product | Admin |

### Orders

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/api/orders` | Create new order | User |
| GET | `/api/orders/my` | Get current user's orders | User |
| GET | `/api/orders/:id` | Get order by ID | User (own orders) |
| GET | `/api/orders` | Get all orders | Admin |

---

## 📝 API Usage Examples

### 1. Register User

```bash
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "role": "user"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "created_at": "2025-11-27T10:00:00.000Z"
  }
}
```

### 2. Login

```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### 3. Create Product (Admin)

```bash
POST /api/products
Authorization: Bearer <admin_token>
Content-Type: multipart/form-data

name=Laptop
description=Gaming laptop with RTX 4060
price=1500.00
stock=10
image=<file>
```

**Response:**
```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": 1,
    "name": "Laptop",
    "description": "Gaming laptop with RTX 4060",
    "price": "1500.00",
    "stock": 10,
    "image_url": "https://res.cloudinary.com/...",
    "cloudinary_id": "inventory-products/abc123",
    "created_at": "2025-11-27T10:05:00.000Z",
    "updated_at": "2025-11-27T10:05:00.000Z"
  }
}
```


### 4. Get Products with Filters

```bash
GET /api/products?page=1&limit=10&minPrice=100&maxPrice=2000&search=laptop
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Laptop",
      "description": "Gaming laptop with RTX 4060",
      "price": "1500.00",
      "stock": 10,
      "image_url": "https://res.cloudinary.com/...",
      "created_at": "2025-11-27T10:05:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "totalProducts": 1,
    "limit": 10
  }
}
```

### 5. Place Order

```bash
POST /api/orders
Authorization: Bearer <user_token>
Content-Type: application/json

{
  "items": [
    { "product_id": 1, "quantity": 2 },
    { "product_id": 3, "quantity": 1 }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Order placed successfully",
  "data": {
    "id": 1,
    "user_id": 1,
    "total_amount": "3100.00",
    "status": "pending",
    "created_at": "2025-11-27T10:10:00.000Z",
    "items": [
      {
        "product_id": 1,
        "product_name": "Laptop",
        "quantity": 2,
        "price_at_order": "1500.00",
        "subtotal": 3000
      },
      {
        "product_id": 3,
        "product_name": "Mouse",
        "quantity": 1,
        "price_at_order": "100.00",
        "subtotal": 100
      }
    ]
  }
}
```

---

## 🔒 Security Features

### 1. **JWT Authentication**
- Tokens expire based on `JWT_EXPIRY` configuration
- Secure token verification on protected routes

### 2. **Password Security**
- Bcrypt hashing with 12 salt rounds
- Passwords never stored in plain text

### 3. **Rate Limiting**
- Login endpoint: 5 attempts per 15 minutes
- Configurable per endpoint

### 4. **Helmet Security Headers**
- XSS protection
- Content Security Policy
- HSTS (HTTP Strict Transport Security)

### 5. **CORS Configuration**
- Configurable allowed origins
- Credentials support

### 6. **Input Validation**
- Zod schemas for all inputs
- Sanitization and type coercion

---

## 📊 Database Schema

### Users Table
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Products Table
```sql
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  cloudinary_id VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Orders Table
```sql
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Order Items Table
```sql
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL,
  price_at_order DECIMAL(10,2) NOT NULL
);
```

### Audit Log Table
```sql
CREATE TABLE audit_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(50) NOT NULL,
  resource VARCHAR(100) NOT NULL,
  payload JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🔄 Background Jobs

### Order Processing Worker

When an order is placed, a background job is automatically queued to generate an invoice. The worker:

1. Fetches complete order details
2. Generates invoice with tax calculations
3. Saves invoice as JSON file in `/src/invoices/`
4. Logs all operations with Winston

**Invoice File Example** (`order_1.json`):
```json
{
  "invoiceNumber": "INV-00000001",
  "orderId": 1,
  "orderDate": "2025-11-27T10:10:00.000Z",
  "customerEmail": "john@example.com",
  "status": "pending",
  "items": [
    {
      "product_id": 1,
      "product_name": "Laptop",
      "quantity": 2,
      "price_at_order": "1500.00",
      "subtotal": 3000
    }
  ],
  "subtotal": 3000,
  "tax": 300,
  "totalAmount": 3300,
  "generatedAt": "2025-11-27T10:10:05.000Z",
  "processingTime": 1234
}
```

---

## 📝 Logging

Winston logger writes to:
- `logs/error.log` - Error level logs
- `logs/combined.log` - All logs
- `logs/exceptions.log` - Uncaught exceptions
- `logs/rejections.log` - Unhandled promise rejections
- Console (development only)

---

## 🧪 Database Migrations

### Create New Migration
```bash
npm run migrate:create <migration-name>
```

### Run Migrations
```bash
npm run migrate:up
```

### Rollback Migrations
```bash
npm run migrate:down
```

---

## 🚨 Error Handling

All errors are handled by the global error handler and return consistent JSON responses:

```json
{
  "success": false,
  "error": "Error message here",
  "details": [] // Optional: validation errors
}
```

---

## 🔧 Configuration

### Redis Caching
- Product list cached for 1 hour
- Automatic cache invalidation on product changes
- Cache keys: `products:list:{filters}`

### File Upload
- Maximum file size: 2MB
- Allowed formats: JPEG, JPG, PNG, WebP
- Images stored in Cloudinary

### Transaction Management
- Orders use PostgreSQL transactions
- Stock locked with `SELECT ... FOR UPDATE`
- Automatic rollback on errors

---

## 📦 Production Deployment

### 1. Environment Setup
- Set `NODE_ENV=production`
- Use strong `JWT_SECRET`
- Configure production database
- Set up Redis instance
- Configure Cloudinary

### 2. Process Management
Use a process manager like PM2:

```bash
# Install PM2
npm install -g pm2

# Start server
pm2 start src/server.js --name inventory-api

# Start worker
pm2 start src/jobs/worker.js --name inventory-worker

# Save PM2 configuration
pm2 save

# Setup startup script
pm2 startup
```

### 3. Nginx Configuration (Optional)
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

---

## 📄 License

This project is licensed under the MIT License.

---

## 👨‍💻 Author

Your Name

---

## 🙏 Acknowledgments

- Express.js team
- PostgreSQL community
- Redis team
- BullMQ developers
- Cloudinary
- All open-source contributors

---

## 📧 Support

For issues or questions, please open an issue on the repository or contact the maintainers.

---

**Happy Coding! 🚀**
