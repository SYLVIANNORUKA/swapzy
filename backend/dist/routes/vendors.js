"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const vendorService_1 = require("../services/vendorService");
const auth_1 = require("../middleware/auth");
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const router = (0, express_1.Router)();
router.post('/become', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const result = await vendorService_1.VendorService.becomeVendor(userId);
        res.status(201).json({
            success: true,
            message: 'Successfully became a vendor with Paystack integration',
            data: result,
        });
    }
    catch (error) {
        if (error.message === 'User already has a vendor profile' ||
            error.message === 'User already has Paystack integration' ||
            error.message === 'User not found' ||
            error.message.includes('Phone number is required')) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.get('/', async (req, res, next) => {
    try {
        const { search, minRate, maxRate, minAmount, maxAmount, sortBy, sortOrder } = req.query;
        const query = {};
        if (search)
            query.search = search;
        if (minRate)
            query.minRate = parseFloat(minRate);
        if (maxRate)
            query.maxRate = parseFloat(maxRate);
        if (minAmount)
            query.minAmount = parseFloat(minAmount);
        if (maxAmount)
            query.maxAmount = parseFloat(maxAmount);
        if (sortBy)
            query.sortBy = sortBy;
        if (sortOrder)
            query.sortOrder = sortOrder;
        const vendors = Object.keys(query).length > 0
            ? await vendorService_1.VendorService.searchVendors(query)
            : await vendorService_1.VendorService.getAllVendors();
        res.json({
            success: true,
            data: vendors,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/:id', async (req, res, next) => {
    try {
        const { id } = req.params;
        const vendor = await vendorService_1.VendorService.getVendorById(id);
        res.json({
            success: true,
            data: vendor,
        });
    }
    catch (error) {
        if (error.message === 'Vendor not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        next(error);
    }
});
router.put('/:id', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.userId;
        const { businessName, strkRatePerNaira, minAmount, maxAmount } = req.body;
        const existingVendor = await vendorService_1.VendorService.getVendorById(id);
        if (existingVendor.userId !== userId) {
            const error = new Error('Unauthorized to update this vendor profile');
            error.statusCode = 403;
            return next(error);
        }
        const updateData = {};
        if (businessName)
            updateData.businessName = businessName;
        if (strkRatePerNaira)
            updateData.strkRatePerNaira = parseFloat(strkRatePerNaira);
        if (minAmount)
            updateData.minAmount = parseFloat(minAmount);
        if (maxAmount)
            updateData.maxAmount = parseFloat(maxAmount);
        if (updateData.minAmount && updateData.maxAmount && updateData.minAmount >= updateData.maxAmount) {
            const error = new Error('Min amount must be less than max amount');
            error.statusCode = 400;
            return next(error);
        }
        const vendor = await vendorService_1.VendorService.updateVendor(id, updateData);
        res.json({
            success: true,
            message: 'Vendor profile updated successfully',
            data: vendor,
        });
    }
    catch (error) {
        if (error.message === 'Vendor not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        next(error);
    }
});
router.get('/user/profile', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const vendor = await vendorService_1.VendorService.getVendorByUserId(userId);
        if (!vendor) {
            const error = new Error('Vendor profile not found');
            error.statusCode = 404;
            return next(error);
        }
        res.json({
            success: true,
            data: vendor,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/user/status', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                fullName: true,
                isVendor: true,
                paystackCustomerId: true,
                paystackCustomerCode: true,
            },
        });
        if (!user) {
            const error = new Error('User not found');
            error.statusCode = 404;
            return next(error);
        }
        const vendor = await vendorService_1.VendorService.getVendorByUserId(userId);
        res.json({
            success: true,
            data: {
                isVendor: user.isVendor,
                hasPaystackIntegration: !!user.paystackCustomerId,
                hasVendorProfile: !!vendor,
                user: user,
                vendor: vendor,
            },
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=vendors.js.map