import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { Request, Response, NextFunction } from 'express';
import { CronService } from '../services/cronService';

const router = Router();

/**
 * @swagger
 * /api/admin/cron/status:
 *   get:
 *     summary: Get status of all cron jobs
 *     description: Returns the status of all scheduled cron jobs
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cron job status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   additionalProperties:
 *                     type: string
 *                   example:
 *                     order-expiration: "scheduled"
 *       401:
 *         description: Unauthorized
 */
router.get('/cron/status', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = CronService.getStatus();
    
    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/admin/cron/trigger-expiration-check:
 *   post:
 *     summary: Manually trigger order expiration check
 *     description: |
 *       Manually triggers the order expiration check process.
 *       Useful for testing or immediate processing of expired orders.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Order expiration check completed successfully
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
 *                   example: "Order expiration check completed"
 *                 data:
 *                   type: object
 *                   properties:
 *                     cancelledCount:
 *                       type: number
 *                       example: 3
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post('/cron/trigger-expiration-check', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cancelledCount = await CronService.triggerOrderExpirationCheck();
    
    res.json({
      success: true,
      message: 'Order expiration check completed',
      data: {
        cancelledCount,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router; 