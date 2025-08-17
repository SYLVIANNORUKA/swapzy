"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const exchangeRateService_1 = require("../services/exchangeRateService");
const router = (0, express_1.Router)();
router.get('/current', async (req, res, next) => {
    try {
        const rate = await exchangeRateService_1.ExchangeRateService.getCurrentUSDToNGNRate();
        res.json({
            success: true,
            data: {
                rate,
                lastUpdated: new Date().toISOString(),
            },
        });
    }
    catch (error) {
        next(error);
    }
});
router.get('/vendor-limits', async (req, res, next) => {
    try {
        const rateInfo = await exchangeRateService_1.ExchangeRateService.getRateInfo();
        res.json({
            success: true,
            data: rateInfo,
        });
    }
    catch (error) {
        next(error);
    }
});
router.post('/validate', async (req, res, next) => {
    try {
        const { rate } = req.body;
        if (!rate || isNaN(rate)) {
            const error = new Error('Rate is required and must be a valid number');
            error.statusCode = 400;
            return next(error);
        }
        const validation = await exchangeRateService_1.ExchangeRateService.validateVendorRate(parseFloat(rate));
        res.json({
            success: true,
            data: validation,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=rates.js.map