import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

// Import Swagger configuration
import { swaggerUi, specs } from './config/swagger';

// Import routes
import authRoutes from './routes/auth';
import vendorRoutes from './routes/vendors';
import paymentRoutes from './routes/payment';
import blockchainRoutes from './routes/blockchain';
import userRoutes from './routes/user';
import ratesRoutes from './routes/rates';
import listingsRoutes from './routes/listings';
import accountsRoutes from './routes/accounts';
import ordersRoutes from './routes/orders';
import webhookRoutes from './routes/webhook';
import adminRoutes from './routes/admin';

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';

// Import services
import { CronService } from './services/cronService';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy settings (for ngrok, nginx, etc.)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3030', // Allow Swagger UI
    process.env.CORS_ORIGIN || 'https://swapzy-ngn.vercel.app',
  ],
  credentials: true,
}));

// Rate limiting (exclude webhook endpoints)
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000000'),
  message: {
    error: 'Too many requests from this IP, please try again later.',
  },
  skip: (req) => {
    // Skip rate limiting for webhook endpoints
    return req.path.startsWith('/api/webhook');
  },
});

app.use('/api/', limiter);

// Logging middleware
app.use(morgan('combined'));

// Special handling for webhook routes (raw body needed for signature verification)
app.use('/api/webhook', webhookRoutes);

// Body parsing middleware (after webhook routes)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Database test endpoint
app.get('/db-test', async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    await prisma.$connect();
    await prisma.$disconnect();
    res.json({ 
      status: 'OK', 
      message: 'Database connection successful',
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Database test failed:', error);
    res.status(500).json({ 
      status: 'error', 
      message: 'Database connection failed',
      error: error.message || 'Unknown error',
    });
  }
});

// Swagger API documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Swapzy API Documentation',
}));

// API documentation JSON endpoint
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(specs);
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/blockchain', blockchainRoutes);
app.use('/api/user', userRoutes);
app.use('/api/rates', ratesRoutes);
app.use('/api/listings', listingsRoutes);
app.use('/api/accounts', accountsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/admin', adminRoutes);
// Note: webhook routes are registered above, before JSON parsing middleware

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Start server
const server = app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📱 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 CORS Origin: ${process.env.CORS_ORIGIN || 'http://localhost:3000'}`);
  
  // Test database connection
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    await prisma.$connect();
    console.log('✅ Database connected successfully');
    await prisma.$disconnect();
  } catch (dbError) {
    console.error('❌ Database connection failed:', dbError);
  }
  
  // Initialize cron jobs
  try {
    await CronService.initialize();
  } catch (error) {
    console.error('❌ Failed to initialize cron service:', error);
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  
  // Stop cron jobs first
  CronService.stopAll();
  
  server.close(() => {
    console.log('Process terminated');
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  
  // Stop cron jobs first
  CronService.stopAll();
  
  server.close(() => {
    console.log('Process terminated');
  });
});

export default app; 