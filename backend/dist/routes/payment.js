"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const paystackService_1 = require("../services/paystackService");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.post('/webhook', async (req, res, next) => {
    try {
        const signature = req.headers['x-paystack-signature'];
        const payload = req.body;
        if (!signature) {
            const error = new Error('Missing webhook signature');
            error.statusCode = 400;
            return next(error);
        }
        await paystackService_1.PaystackService.handleWebhook(payload, signature);
        res.status(200).json({
            success: true,
            message: 'Webhook processed successfully',
        });
    }
    catch (error) {
        console.error('Webhook error:', error);
        const appError = new Error(error.message || 'Webhook processing failed');
        appError.statusCode = 400;
        next(appError);
    }
});
router.get('/status/:reference', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { reference } = req.params;
        if (!reference) {
            const error = new Error('Payment reference is required');
            error.statusCode = 400;
            return next(error);
        }
        const status = await paystackService_1.PaystackService.getTransactionStatus(reference);
        res.json({
            success: true,
            data: status,
        });
    }
    catch (error) {
        if (error.message.includes('not found')) {
            const appError = new Error('Payment not found');
            appError.statusCode = 404;
            return next(appError);
        }
        next(error);
    }
});
router.post('/verify', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { reference } = req.body;
        if (!reference) {
            const error = new Error('Payment reference is required');
            error.statusCode = 400;
            return next(error);
        }
        const paymentData = await paystackService_1.PaystackService.verifyPayment(reference);
        res.json({
            success: true,
            message: 'Payment verified successfully',
            data: paymentData,
        });
    }
    catch (error) {
        if (error.message.includes('not found')) {
            const appError = new Error('Payment not found');
            appError.statusCode = 404;
            return next(appError);
        }
        next(error);
    }
});
router.post('/virtual-account', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { transactionId, amount, customerEmail, metadata } = req.body;
        if (!transactionId || !amount || !customerEmail) {
            const error = new Error('Transaction ID, amount, and customer email are required');
            error.statusCode = 400;
            return next(error);
        }
        if (amount <= 0) {
            const error = new Error('Amount must be greater than zero');
            error.statusCode = 400;
            return next(error);
        }
        const virtualAccount = await paystackService_1.PaystackService.generateVirtualAccount(transactionId, amount, customerEmail, metadata);
        res.status(201).json({
            success: true,
            message: 'Virtual account generated successfully',
            data: virtualAccount,
        });
    }
    catch (error) {
        const appError = new Error(error.message || 'Failed to generate virtual account');
        appError.statusCode = 400;
        next(appError);
    }
});
router.post('/transfer', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { accountNumber, bankCode, accountName, amount, reference, reason } = req.body;
        if (!accountNumber || !bankCode || !accountName || !amount || !reference) {
            const error = new Error('Account number, bank code, account name, amount, and reference are required');
            error.statusCode = 400;
            return next(error);
        }
        if (amount <= 0) {
            const error = new Error('Amount must be greater than zero');
            error.statusCode = 400;
            return next(error);
        }
        const recipientCode = await paystackService_1.PaystackService.createTransferRecipient(accountNumber, bankCode, accountName);
        const transfer = await paystackService_1.PaystackService.initiateTransfer(recipientCode, amount, reference, reason || 'Payment transfer');
        res.status(201).json({
            success: true,
            message: 'Transfer initiated successfully',
            data: transfer,
        });
    }
    catch (error) {
        const appError = new Error(error.message || 'Failed to initiate transfer');
        appError.statusCode = 400;
        next(appError);
    }
});
router.get('/banks', async (req, res, next) => {
    try {
        const banks = await paystackService_1.PaystackService.listBanks();
        res.json({
            success: true,
            data: banks,
        });
    }
    catch (error) {
        next(error);
    }
});
router.post('/resolve-account', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { accountNumber, bankCode } = req.body;
        if (!accountNumber || !bankCode) {
            const error = new Error('Account number and bank code are required');
            error.statusCode = 400;
            return next(error);
        }
        const accountInfo = await paystackService_1.PaystackService.resolveAccountNumber(accountNumber, bankCode);
        res.json({
            success: true,
            message: 'Account resolved successfully',
            data: accountInfo,
        });
    }
    catch (error) {
        if (error.message.includes('Could not resolve')) {
            const appError = new Error('Account number could not be resolved');
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=payment.js.map