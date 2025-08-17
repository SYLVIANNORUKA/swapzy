"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const cronService_1 = require("../services/cronService");
const router = (0, express_1.Router)();
router.get('/cron/status', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const status = cronService_1.CronService.getStatus();
        res.json({
            success: true,
            data: status,
        });
    }
    catch (error) {
        next(error);
    }
});
router.post('/cron/trigger-expiration-check', auth_1.authenticateToken, async (req, res, next) => {
    try {
        const cancelledCount = await cronService_1.CronService.triggerOrderExpirationCheck();
        res.json({
            success: true,
            message: 'Order expiration check completed',
            data: {
                cancelledCount,
            },
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=admin.js.map