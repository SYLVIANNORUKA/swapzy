"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const orderService_1 = require("../services/orderService");
const vendorService_1 = require("../services/vendorService");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.post('/', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { listingId, amountStrk, userBankAccountId } = req.body;
        if (!listingId || !amountStrk || !userBankAccountId) {
            const error = new Error('Listing ID, amount, and bank account are required');
            error.statusCode = 400;
            return next(error);
        }
        if (isNaN(amountStrk) || amountStrk <= 0) {
            const error = new Error('Amount must be a positive number');
            error.statusCode = 400;
            return next(error);
        }
        const result = await orderService_1.OrderService.createOrder(userId, {
            listingId,
            amountStrk: parseFloat(amountStrk),
            userBankAccountId,
        });
        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            data: result,
        });
    }
    catch (error) {
        if (error.message.includes('not found') ||
            error.message.includes('wallet address') ||
            error.message.includes('bank account') ||
            error.message.includes('amount') ||
            error.message.includes('inactive') ||
            error.message.includes('cannot place orders on your own listings')) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.get('/:id', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const order = await orderService_1.OrderService.getOrderById(id, userId);
        res.json({
            success: true,
            data: order,
        });
    }
    catch (error) {
        if (error.message === 'Order not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        next(error);
    }
});
router.get('/:id/status', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const order = await orderService_1.OrderService.getOrderById(id, userId);
        let nextAction = '';
        let redirectTo = '';
        let vendorWallet = undefined;
        switch (order.status) {
            case 'PENDING':
                nextAction = 'Transfer NGN to vendor account';
                redirectTo = 'payment-pending';
                break;
            case 'PAYMENT_CONFIRMED':
                nextAction = 'Send STRK USDT to complete the order';
                redirectTo = 'send-strk';
                vendorWallet = order.vendor.user.walletAddress;
                break;
            case 'STRK_PENDING':
                nextAction = 'Transaction verified, processing transfer...';
                redirectTo = 'processing';
                break;
            case 'STRK_CONFIRMED':
                nextAction = 'Order being processed';
                redirectTo = 'processing';
                break;
            case 'COMPLETED':
                nextAction = 'Order completed successfully';
                redirectTo = 'completed';
                break;
            case 'CANCELLED':
                nextAction = 'Create a new order';
                redirectTo = 'listings';
                break;
            case 'EXPIRED':
                nextAction = 'Create a new order';
                redirectTo = 'listings';
                break;
            default:
                nextAction = 'Check order details';
                redirectTo = 'order-details';
        }
        res.json({
            success: true,
            data: {
                orderId: order.id,
                status: order.status,
                nextAction,
                redirectTo,
                vendorWallet,
                amountStrk: order.amountStrk,
                expiresAt: order.paymentExpiresAt,
            },
        });
    }
    catch (error) {
        if (error.message === 'Order not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        next(error);
    }
});
router.get('/my/orders', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const orders = await orderService_1.OrderService.getUserOrders(userId);
        res.json({
            success: true,
            data: orders,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/vendor/orders', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const vendor = await vendorService_1.VendorService.getVendorByUserId(userId);
        if (!vendor) {
            const error = new Error('Only vendors can view vendor orders');
            error.statusCode = 403;
            return next(error);
        }
        const orders = await orderService_1.OrderService.getVendorOrders(vendor.id);
        res.json({
            success: true,
            data: orders,
        });
    }
    catch (error) {
        next(error);
    }
});
router.post('/:id/submit-hash', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const { transactionHash } = req.body;
        if (!transactionHash) {
            const error = new Error('Transaction hash is required');
            error.statusCode = 400;
            return next(error);
        }
        const updatedOrder = await orderService_1.OrderService.submitStrkTransactionHash(id, transactionHash, userId);
        res.json({
            success: true,
            message: 'Transaction hash submitted successfully',
            data: updatedOrder,
        });
    }
    catch (error) {
        if (error.message.includes('not found')) {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message.includes('state') || error.message.includes('Only') || error.message.includes('Cannot submit transaction hash')) {
            const appError = new Error(error.message);
            appError.statusCode = 403;
            return next(appError);
        }
        if (error.message.includes('already been completed')) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        if (error.message.includes('verification failed') || error.message.includes('Missing wallet addresses')) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.put('/:id/status', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const { status } = req.body;
        const validStatuses = ['PENDING', 'PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'STRK_PENDING', 'STRK_CONFIRMED', 'COMPLETED', 'CANCELLED', 'EXPIRED'];
        if (!status || !validStatuses.includes(status)) {
            const error = new Error('Valid status is required');
            error.statusCode = 400;
            return next(error);
        }
        const updatedOrder = await orderService_1.OrderService.updateOrderStatus(id, status, userId);
        res.json({
            success: true,
            message: 'Order status updated successfully',
            data: updatedOrder,
        });
    }
    catch (error) {
        if (error.message.includes('not found')) {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=orders.js.map