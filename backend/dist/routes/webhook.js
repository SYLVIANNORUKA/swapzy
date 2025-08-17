"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const webhookService_1 = require("../services/webhookService");
const router = (0, express_1.Router)();
const rawBodyParser = (req, res, next) => {
    if (req.is('application/json')) {
        let data = '';
        req.setEncoding('utf8');
        req.on('data', (chunk) => {
            data += chunk;
        });
        req.on('end', () => {
            req.rawBody = data;
            try {
                req.body = JSON.parse(data);
            }
            catch (error) {
                const appError = new Error('Invalid JSON payload');
                appError.statusCode = 400;
                return next(appError);
            }
            next();
        });
    }
    else {
        next();
    }
};
router.post('/paystack', rawBodyParser, async (req, res, next) => {
    try {
        const signature = req.headers['x-paystack-signature'];
        const rawBody = req.rawBody;
        if (!signature) {
            const error = new Error('Missing webhook signature');
            error.statusCode = 400;
            return next(error);
        }
        const isValid = webhookService_1.WebhookService.verifyWebhookSignature(rawBody, signature);
        if (!isValid) {
            const error = new Error('Invalid webhook signature');
            error.statusCode = 400;
            return next(error);
        }
        await webhookService_1.WebhookService.processWebhookEvent(req.body);
        res.json({
            success: true,
            message: 'Webhook processed successfully',
        });
    }
    catch (error) {
        console.error('Webhook processing error:', error);
        res.status(200).json({
            success: false,
            message: 'Webhook received but processing failed',
            error: error.message,
        });
    }
});
router.post('/test', async (req, res, next) => {
    try {
        if (process.env.NODE_ENV === 'production') {
            const error = new Error('Test endpoint not available in production');
            error.statusCode = 404;
            return next(error);
        }
        console.log('Test webhook received:', req.body);
        res.json({
            success: true,
            message: 'Test webhook received',
            body: req.body,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=webhook.js.map