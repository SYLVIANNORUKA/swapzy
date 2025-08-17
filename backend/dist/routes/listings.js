"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const listingService_1 = require("../services/listingService");
const vendorService_1 = require("../services/vendorService");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', async (req, res, next) => {
    try {
        const { orderType, minRate, maxRate, minAmount, maxAmount, sortBy, sortOrder } = req.query;
        const filters = {};
        if (orderType)
            filters.orderType = orderType;
        if (minRate)
            filters.minRate = parseFloat(minRate);
        if (maxRate)
            filters.maxRate = parseFloat(maxRate);
        if (minAmount)
            filters.minAmount = parseFloat(minAmount);
        if (maxAmount)
            filters.maxAmount = parseFloat(maxAmount);
        if (sortBy)
            filters.sortBy = sortBy;
        if (sortOrder)
            filters.sortOrder = sortOrder;
        const listings = await listingService_1.ListingService.getAllListings(filters);
        res.json({
            success: true,
            data: listings,
        });
    }
    catch (error) {
        next(error);
    }
});
router.post('/', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { orderType, rate, minAmount, maxAmount } = req.body;
        const vendor = await vendorService_1.VendorService.getVendorByUserId(userId);
        if (!vendor) {
            const error = new Error('Only vendors can create listings');
            error.statusCode = 403;
            return next(error);
        }
        if (!orderType || !rate || !minAmount || !maxAmount) {
            const error = new Error('Order type, rate, min amount, and max amount are required');
            error.statusCode = 400;
            return next(error);
        }
        if (isNaN(rate) || isNaN(minAmount) || isNaN(maxAmount)) {
            const error = new Error('Rate, min amount, and max amount must be valid numbers');
            error.statusCode = 400;
            return next(error);
        }
        if (!['BUY', 'SELL'].includes(orderType)) {
            const error = new Error('Order type must be BUY or SELL');
            error.statusCode = 400;
            return next(error);
        }
        const listing = await listingService_1.ListingService.createListing(vendor.id, {
            orderType: orderType,
            rate: parseFloat(rate),
            minAmount: parseFloat(minAmount),
            maxAmount: parseFloat(maxAmount),
        });
        res.status(201).json({
            success: true,
            message: 'Listing created successfully',
            data: listing,
        });
    }
    catch (error) {
        if (error.message.includes('not found') ||
            error.message.includes('not active') ||
            error.message.includes('bank account') ||
            error.message.includes('wallet address') ||
            error.message.includes('Rate too') ||
            error.message.includes('amount')) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            return next(appError);
        }
        next(error);
    }
});
router.get('/:id', async (req, res, next) => {
    try {
        const { id } = req.params;
        const listing = await listingService_1.ListingService.getListingById(id);
        res.json({
            success: true,
            data: listing,
        });
    }
    catch (error) {
        if (error.message === 'Listing not found') {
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
        const { rate, minAmount, maxAmount, isActive } = req.body;
        const vendor = await vendorService_1.VendorService.getVendorByUserId(userId);
        if (!vendor) {
            const error = new Error('Only vendors can update listings');
            error.statusCode = 403;
            return next(error);
        }
        const updateData = {};
        if (rate !== undefined)
            updateData.rate = parseFloat(rate);
        if (minAmount !== undefined)
            updateData.minAmount = parseFloat(minAmount);
        if (maxAmount !== undefined)
            updateData.maxAmount = parseFloat(maxAmount);
        if (isActive !== undefined)
            updateData.isActive = Boolean(isActive);
        const listing = await listingService_1.ListingService.updateListing(id, vendor.id, updateData);
        res.json({
            success: true,
            message: 'Listing updated successfully',
            data: listing,
        });
    }
    catch (error) {
        if (error.message === 'Listing not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message === 'Unauthorized to update this listing') {
            const appError = new Error(error.message);
            appError.statusCode = 403;
            return next(appError);
        }
        if (error.message.includes('Rate too') || error.message.includes('amount')) {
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
        const vendor = await vendorService_1.VendorService.getVendorByUserId(userId);
        if (!vendor) {
            const error = new Error('Only vendors can delete listings');
            error.statusCode = 403;
            return next(error);
        }
        const result = await listingService_1.ListingService.deleteListing(id, vendor.id);
        res.json({
            success: true,
            message: result.message,
        });
    }
    catch (error) {
        if (error.message === 'Listing not found') {
            const appError = new Error(error.message);
            appError.statusCode = 404;
            return next(appError);
        }
        if (error.message === 'Unauthorized to delete this listing') {
            const appError = new Error(error.message);
            appError.statusCode = 403;
            return next(appError);
        }
        next(error);
    }
});
router.get('/vendor/:vendorId', async (req, res, next) => {
    try {
        const { vendorId } = req.params;
        const listings = await listingService_1.ListingService.getVendorListings(vendorId);
        res.json({
            success: true,
            data: listings,
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/my/listings', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const vendor = await vendorService_1.VendorService.getVendorByUserId(userId);
        if (!vendor) {
            const error = new Error('Only vendors can view their listings');
            error.statusCode = 403;
            return next(error);
        }
        const listings = await listingService_1.ListingService.getVendorListings(vendor.id);
        res.json({
            success: true,
            data: listings,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=listings.js.map