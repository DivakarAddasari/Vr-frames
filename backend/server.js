const path = require('path');
const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const { testConnection } = require('./config/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const contactRoutes = require('./routes/contactRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Security headers (lightweight, zero extra dependencies)
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// CORS configuration
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not permitted by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check endpoint
app.get('/api/health', async (_req, res) => {
  let dbConnected = false;
  let dbMessage = 'Connected';
  try {
    await testConnection();
    dbConnected = true;
  } catch (err) {
    dbMessage = err.code || err.message;
  }

  return res.status(dbConnected ? 200 : 503).json({
    success: dbConnected,
    service: 'VR Frames API',
    status: dbConnected ? 'healthy' : 'database_unavailable',
    database: dbConnected ? config.db.database : dbMessage,
    timestamp: new Date().toISOString(),
  });
});

// REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler for unknown API routes
app.use('/api/*', notFoundHandler);

// Serve static frontend assets
const frontendDir = path.resolve(__dirname, '../frontend');
app.use(express.static(frontendDir));

// Root route & clean extensionless page support
app.get('/', (_req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// Fallback for unknown non-API routes
app.use((_req, res) => {
  res.status(404).sendFile(path.join(frontendDir, 'index.html'));
});

// Global error handler
app.use(errorHandler);

if (require.main === module) {
  app.listen(config.port, async () => {
    console.log(`\n========================================`);
    console.log(`  VR Frames Server Running`);
    console.log(`  URL : http://localhost:${config.port}`);
    console.log(`  API : http://localhost:${config.port}/api/health`);
    console.log(`========================================`);
    try {
      await testConnection();
      console.log(`MySQL connected: ${config.db.database}@${config.db.host}:${config.db.port}`);
    } catch (err) {
      console.warn(
        `[Warning] MySQL not connected yet (${err.code || err.message}).\n` +
          `Start MySQL, configure .env, and run: npm run db:init`
      );
    }
  });
}

module.exports = app;
