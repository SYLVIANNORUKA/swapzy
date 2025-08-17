"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const transactionService_1 = require("../services/transactionService");
const auth_1 = require("../middleware/auth");
const validation_1 = require("../middleware/validation");
const router = (0, express_1.Router)();
router.post('/sell', auth_1.authenticateToken, validation_1.validateTradeRequest, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { vendorId, amountStrk, walletAddress } = req.body;
        if (!walletAddress) {
            const error = new Error('Wallet address is required for sell transactions');
            error.statusCode = 400;
            return next(error);
        }
        const transaction = await transactionService_1.TransactionService.createTransaction({
            type: 'SELL',
            amountStrk: parseFloat(amountStrk),
            vendorId,
            userId,
            walletAddress,
        });
        res.status(201).json({
            success: true,
            message: 'Sell transaction created successfully',
            data: transaction,
        });
    }
    catch (error) {
        if (error.message.includes('Amount must be between')) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.post('/buy', auth_1.authenticateToken, validation_1.validateTradeRequest, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { vendorId, amountStrk, walletAddress } = req.body;
        if (!walletAddress) {
            const error = new Error('Wallet address is required for buy transactions');
            error.statusCode = 400;
            return next(error);
        }
        const transaction = await transactionService_1.TransactionService.createTransaction({
            type: 'BUY',
            amountStrk: parseFloat(amountStrk),
            vendorId,
            userId,
            walletAddress,
        });
        res.status(201).json({
            success: true,
            message: 'Buy transaction created successfully',
            data: transaction,
        });
    }
    catch (error) {
        if (error.message.includes('Amount must be between')) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.get('/transactions', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { type, status, page, limit } = req.query;
        const filters = {};
        if (type)
            filters.type = type;
        if (status)
            filters.status = status;
        if (page)
            filters.page = parseInt(page);
        if (limit)
            filters.limit = parseInt(limit);
        const result = await transactionService_1.TransactionService.getUserTransactions(userId, filters);
        res.json({
            success: true,
            data: result.transactions,
            pagination: result.pagination,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/transactions/:id', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const transaction = await transactionService_1.TransactionService.getTransactionById(id);
        const canView = transaction.buyerId === userId ||
            transaction.sellerId === userId ||
            transaction.vendor.userId === userId;
        if (!canView) {
            const error = new Error('Unauthorized to view this transaction');
            error.statusCode = 403;
            return next(error);
        }
        res.json({
            success: true,
            data: transaction,
        });
    }
    catch (error) {
        if (error.message === 'Transaction not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        next(error);
    }
});
router.put('/transactions/:id/approve', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const transaction = await transactionService_1.TransactionService.approveTransaction(id, userId);
        res.json({
            success: true,
            message: 'Transaction approved successfully',
            data: transaction,
        });
    }
    catch (error) {
        if (error.message === 'Transaction not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message === 'Unauthorized to approve this transaction') {
            const appError = new Error(error.message);
            appError.statusCode = 403;
            return next(appError);
        }
        if (error.message === 'Transaction cannot be approved in current state') {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.post('/transactions/:id/virtual-account', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const transaction = await transactionService_1.TransactionService.getTransactionById(id);
        const canGenerate = transaction.buyerId === userId ||
            transaction.sellerId === userId ||
            transaction.vendor.userId === userId;
        if (!canGenerate) {
            const error = new Error('Unauthorized to generate virtual account for this transaction');
            error.statusCode = 403;
            return next(error);
        }
        const result = await transactionService_1.TransactionService.generateVirtualAccount(id);
        res.json({
            success: true,
            message: 'Virtual account generated successfully',
            data: result,
        });
    }
    catch (error) {
        if (error.message === 'Transaction not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message === 'Transaction must be approved first') {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.post('/transactions/:id/submit-hash', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const { hash } = req.body;
        if (!hash) {
            const error = new Error('Transaction hash is required');
            error.statusCode = 400;
            return next(error);
        }
        const transaction = await transactionService_1.TransactionService.submitBlockchainHash(id, hash, userId);
        res.json({
            success: true,
            message: 'Blockchain transaction hash submitted successfully',
            data: transaction,
        });
    }
    catch (error) {
        if (error.message === 'Transaction not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message === 'Unauthorized to submit blockchain hash') {
            const appError = new Error(error.message);
            appError.statusCode = 403;
            return next(appError);
        }
        if (error.message === 'Payment must be confirmed before submitting blockchain hash') {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.put('/transactions/:id/cancel', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const { reason } = req.body;
        const transaction = await transactionService_1.TransactionService.cancelTransaction(id, userId, reason);
        res.json({
            success: true,
            message: 'Transaction cancelled successfully',
            data: transaction,
        });
    }
    catch (error) {
        if (error.message === 'Transaction not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message === 'Unauthorized to cancel this transaction') {
            const appError = new Error(error.message);
            appError.statusCode = 403;
            return next(appError);
        }
        if (error.message === 'Transaction cannot be cancelled in current state') {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.get('/vendor/transactions', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { type, status, page, limit } = req.query;
        const { VendorService } = await Promise.resolve().then(() => __importStar(require('../services/vendorService')));
        const vendor = await VendorService.getVendorByUserId(userId);
        if (!vendor) {
            const error = new Error('Vendor profile not found');
            error.statusCode = 404;
            return next(error);
        }
        const filters = {};
        if (type)
            filters.type = type;
        if (status)
            filters.status = status;
        if (page)
            filters.page = parseInt(page);
        if (limit)
            filters.limit = parseInt(limit);
        const result = await transactionService_1.TransactionService.getVendorTransactions(vendor.id, filters);
        res.json({
            success: true,
            data: result.transactions,
            pagination: result.pagination,
        });
    }
    catch (error) {
        next(error);
    }
});
router.post('/check-expired', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const expiredCount = await transactionService_1.TransactionService.checkExpiredTransactions();
        res.json({
            success: true,
            message: `${expiredCount} expired transactions updated`,
            data: { expiredCount },
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=trade.js.map