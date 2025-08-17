import { Router } from 'express';
import { ExchangeRateService } from '../services/exchangeRateService';
import { AppError } from '../middleware/errorHandler';
import { Request, Response, NextFunction } from 'express';

const router = Router();

/**
 * @swagger
 * /api/rates/current:
 *   get:
 *     summary: Get current USD to NGN exchange rate
 *     description: Fetches the current USD to NGN exchange rate from external APIs
 *     tags: [Exchange Rates]
 *     responses:
 *       200:
 *         description: Current exchange rate retrieved successfully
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
 *                   properties:
 *                     rate:
 *                       type: number
 *                       description: Current USD to NGN rate
 *                       example: 1580.50
 *                     lastUpdated:
 *                       type: string
 *                       format: date-time
 *                       description: When the rate was last updated
 *       500:
 *         description: Failed to fetch exchange rate
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// GET /api/rates/current - Get current USD to NGN rate
router.get('/current', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rate = await ExchangeRateService.getCurrentUSDToNGNRate();

    res.json({
      success: true,
      data: {
        rate,
        lastUpdated: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/rates/vendor-limits:
 *   get:
 *     summary: Get vendor rate limits and current market rate
 *     description: |
 *       Returns current market rate and the allowed minimum/maximum rates 
 *       that vendors can set for their listings (with leverage limits)
 *     tags: [Exchange Rates]
 *     responses:
 *       200:
 *         description: Vendor rate limits retrieved successfully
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
 *                   properties:
 *                     currentRate:
 *                       type: number
 *                       description: Current market rate (USD to NGN)
 *                       example: 1580.50
 *                     minAllowedRate:
 *                       type: number
 *                       description: Minimum rate vendors can set
 *                       example: 1501.48
 *                     maxAllowedRate:
 *                       type: number
 *                       description: Maximum rate vendors can set
 *                       example: 1659.53
 *                     leveragePercentage:
 *                       type: number
 *                       description: Maximum allowed leverage percentage
 *                       example: 5
 *                     lastUpdated:
 *                       type: string
 *                       format: date-time
 *                       description: When the rates were last calculated
 *       500:
 *         description: Failed to calculate rate limits
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// GET /api/rates/vendor-limits - Get vendor rate limits
router.get('/vendor-limits', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rateInfo = await ExchangeRateService.getRateInfo();

    res.json({
      success: true,
      data: rateInfo,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/rates/validate:
 *   post:
 *     summary: Validate a vendor's proposed rate
 *     description: Checks if a proposed vendor rate is within allowed limits
 *     tags: [Exchange Rates]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - rate
 *             properties:
 *               rate:
 *                 type: number
 *                 description: Proposed vendor rate to validate
 *                 example: 1600.00
 *     responses:
 *       200:
 *         description: Rate validation completed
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
 *                   properties:
 *                     isValid:
 *                       type: boolean
 *                       description: Whether the rate is valid
 *                       example: true
 *                     message:
 *                       type: string
 *                       description: Validation message (if invalid)
 *                       example: "Rate is within allowed limits"
 *                     rateInfo:
 *                       type: object
 *                       properties:
 *                         currentRate:
 *                           type: number
 *                         minAllowedRate:
 *                           type: number
 *                         maxAllowedRate:
 *                           type: number
 *                         leveragePercentage:
 *                           type: number
 *       400:
 *         description: Invalid request - rate is required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Failed to validate rate
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// POST /api/rates/validate - Validate vendor rate
router.post('/validate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rate } = req.body;

    if (!rate || isNaN(rate)) {
      const error = new Error('Rate is required and must be a valid number') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const validation = await ExchangeRateService.validateVendorRate(parseFloat(rate));

    res.json({
      success: true,
      data: validation,
    });
  } catch (error) {
    next(error);
  }
});

export default router; 