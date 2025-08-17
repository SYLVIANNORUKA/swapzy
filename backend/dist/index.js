"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const swagger_1 = require("./config/swagger");
const auth_1 = __importDefault(require("./routes/auth"));
const vendors_1 = __importDefault(require("./routes/vendors"));
const payment_1 = __importDefault(require("./routes/payment"));
const blockchain_1 = __importDefault(require("./routes/blockchain"));
const user_1 = __importDefault(require("./routes/user"));
const rates_1 = __importDefault(require("./routes/rates"));
const listings_1 = __importDefault(require("./routes/listings"));
const accounts_1 = __importDefault(require("./routes/accounts"));
const orders_1 = __importDefault(require("./routes/orders"));
const webhook_1 = __importDefault(require("./routes/webhook"));
const admin_1 = __importDefault(require("./routes/admin"));
const errorHandler_1 = require("./middleware/errorHandler");
const notFound_1 = require("./middleware/notFound");
const cronService_1 = require("./services/cronService");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.set('trust proxy', 1);
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3030',
        process.env.CORS_ORIGIN || 'https://swapzy-ngn.vercel.app',
    ],
    credentials: true,
}));
const limiter = (0, express_rate_limit_1.default)({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000000'),
    message: {
        error: 'Too many requests from this IP, please try again later.',
    },
    skip: (req) => {
        return req.path.startsWith('/api/webhook');
    },
});
app.use('/api/', limiter);
app.use((0, morgan_1.default)('combined'));
app.use('/api/webhook', webhook_1.default);
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
    });
});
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
    }
    catch (error) {
        console.error('Database test failed:', error);
        res.status(500).json({
            status: 'error',
            message: 'Database connection failed',
            error: error.message || 'Unknown error',
        });
    }
});
app.use('/api-docs', swagger_1.swaggerUi.serve, swagger_1.swaggerUi.setup(swagger_1.specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Swapzy API Documentation',
}));
app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swagger_1.specs);
});
app.use('/api/auth', auth_1.default);
app.use('/api/vendors', vendors_1.default);
app.use('/api/payment', payment_1.default);
app.use('/api/blockchain', blockchain_1.default);
app.use('/api/user', user_1.default);
app.use('/api/rates', rates_1.default);
app.use('/api/listings', listings_1.default);
app.use('/api/accounts', accounts_1.default);
app.use('/api/orders', orders_1.default);
app.use('/api/admin', admin_1.default);
app.use(notFound_1.notFound);
app.use(errorHandler_1.errorHandler);
const server = app.listen(PORT, async () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📱 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🌐 CORS Origin: ${process.env.CORS_ORIGIN || 'http://localhost:3000'}`);
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        await prisma.$connect();
        console.log('✅ Database connected successfully');
        await prisma.$disconnect();
    }
    catch (dbError) {
        console.error('❌ Database connection failed:', dbError);
    }
    try {
        await cronService_1.CronService.initialize();
    }
    catch (error) {
        console.error('❌ Failed to initialize cron service:', error);
    }
});
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully...');
    cronService_1.CronService.stopAll();
    server.close(() => {
        console.log('Process terminated');
    });
});
process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully...');
    cronService_1.CronService.stopAll();
    server.close(() => {
        console.log('Process terminated');
    });
});
exports.default = app;
//# sourceMappingURL=index.js.map