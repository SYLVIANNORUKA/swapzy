import { Router } from 'express';
import { WebhookService } from '../services/webhookService';
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Raw body parser middleware for webhook signature verification
const rawBodyParser = (req: Request, res: Response, next: NextFunction) => {
  if (req.is('application/json')) {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      data += chunk;
    });
    req.on('end', () => {
      (req as any).rawBody = data;
      try {
        req.body = JSON.parse(data);
      } catch (error) {
        const appError = new Error('Invalid JSON payload') as AppError;
        appError.statusCode = 400;
        return next(appError);
      }
      next();
    });
  } else {
    next();
  }
};

/**
 * @swagger
 * /api/webhook/paystack:
 *   post:
 *     summary: Paystack webhook endpoint
 *     description: |
 *       Receives webhook notifications from Paystack for payment events.
 *       This endpoint handles payment confirmations and updates order statuses.
 *     tags: [Webhooks]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               event:
 *                 type: string
 *                 description: Event type
 *                 example: "charge.success"
 *               data:
 *                 type: object
 *                 description: Event data
 *     responses:
 *       200:
 *         description: Webhook processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Webhook processed successfully"
 *       400:
 *         description: Invalid webhook signature or payload
 *       500:
 *         description: Internal server error
 */
router.post('/paystack', rawBodyParser, async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Get the signature from headers
    const signature = req.headers['x-paystack-signature'] as string;
    const rawBody = (req as any).rawBody;

    if (!signature) {
      const error = new Error('Missing webhook signature') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    // Verify webhook signature
    const isValid = WebhookService.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      const error = new Error('Invalid webhook signature') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    // Process the webhook event
    await WebhookService.processWebhookEvent(req.body);

    res.json({
      success: true,
      message: 'Webhook processed successfully',
    });
  } catch (error: any) {
    console.error('Webhook processing error:', error);
    
    // Always return 200 to Paystack to prevent retries for application errors
    res.status(200).json({
      success: false,
      message: 'Webhook received but processing failed',
      error: error.message,
    });
  }
});

/**
 * @swagger
 * /api/webhook/test:
 *   post:
 *     summary: Test webhook endpoint
 *     description: Test endpoint for webhook functionality (development only)
 *     tags: [Webhooks]
 *     responses:
 *       200:
 *         description: Test successful
 */
router.post('/test', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Only allow in development
    if (process.env.NODE_ENV === 'production') {
      const error = new Error('Test endpoint not available in production') as AppError;
      error.statusCode = 404;
      return next(error);
    }

    console.log('Test webhook received:', req.body);

    res.json({
      success: true,
      message: 'Test webhook received',
      body: req.body,
    });
  } catch (error) {
    next(error);
  }
});

export default router; 