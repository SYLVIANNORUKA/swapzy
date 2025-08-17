"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const accountService_1 = require("../services/accountService");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/banks', async (req, res, next) => {
    try {
        const banks = await accountService_1.AccountService.getBanks();
        res.json({
            success: true,
            data: banks,
        });
    }
    catch (error) {
        next(error);
    }
});
router.post('/resolve', async (req, res, next) => {
    try {
        const { accountNumber, bankCode } = req.body;
        if (!accountNumber || !bankCode) {
            const error = new Error('Account number and bank code are required');
            error.statusCode = 400;
            return next(error);
        }
        const accountDetails = await accountService_1.AccountService.resolveAccountNumber(accountNumber, bankCode);
        res.json({
            success: true,
            data: accountDetails,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const accounts = await accountService_1.AccountService.getUserAccounts(userId);
        res.json({
            success: true,
            data: accounts,
        });
    }
    catch (error) {
        next(error);
    }
});
router.post('/', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { accountNumber, bankCode, accountType, isDefault } = req.body;
        if (!accountNumber || !bankCode || !accountType) {
            const error = new Error('Account number, bank code, and account type are required');
            error.statusCode = 400;
            return next(error);
        }
        if (!['PERSONAL', 'BUSINESS'].includes(accountType)) {
            const error = new Error('Account type must be PERSONAL or BUSINESS');
            error.statusCode = 400;
            return next(error);
        }
        const account = await accountService_1.AccountService.createAccount(userId, {
            accountName: '',
            accountNumber,
            bankCode,
            accountType: accountType,
            isDefault: Boolean(isDefault),
        });
        res.status(201).json({
            success: true,
            message: 'Account added successfully',
            data: account,
        });
    }
    catch (error) {
        if (error.message.includes('Maximum') ||
            error.message.includes('Invalid account') ||
            error.message.includes('already exists') ||
            error.message.includes('User not found')) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.put('/:id', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const { accountNumber, bankCode, accountType, isDefault, isActive } = req.body;
        const updateData = {};
        if (accountNumber)
            updateData.accountNumber = accountNumber;
        if (bankCode)
            updateData.bankCode = bankCode;
        if (accountType)
            updateData.accountType = accountType;
        if (isDefault !== undefined)
            updateData.isDefault = Boolean(isDefault);
        if (isActive !== undefined)
            updateData.isActive = Boolean(isActive);
        const account = await accountService_1.AccountService.updateAccount(id, userId, updateData);
        res.json({
            success: true,
            message: 'Account updated successfully',
            data: account,
        });
    }
    catch (error) {
        if (error.message === 'Account not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message === 'Unauthorized to update this account') {
            const appError = new Error(error.message);
            appError.statusCode = 403;
            return next(appError);
        }
        if (error.message.includes('Invalid account')) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.delete('/:id', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const result = await accountService_1.AccountService.deleteAccount(id, userId);
        res.json({
            success: true,
            message: result.message,
        });
    }
    catch (error) {
        if (error.message === 'Account not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message === 'Unauthorized to delete this account') {
            const appError = new Error(error.message);
            appError.statusCode = 403;
            return next(appError);
        }
        next(error);
    }
});
router.put('/:id/set-default', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const account = await accountService_1.AccountService.setDefaultAccount(id, userId);
        res.json({
            success: true,
            message: 'Default account set successfully',
            data: account,
        });
    }
    catch (error) {
        if (error.message === 'Account not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message === 'Unauthorized to modify this account') {
            const appError = new Error(error.message);
            appError.statusCode = 403;
            return next(appError);
        }
        if (error.message === 'Cannot set inactive account as default') {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=accounts.js.map