import { Router } from 'express';
import { ListingService } from '../services/listingService';
import { VendorService } from '../services/vendorService';
import { authenticateToken } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { Request, Response, NextFunction } from 'express';

const router = Router();

/**
 * @swagger
 * /api/listings:
 *   get:
 *     summary: Get all active listings
 *     description: |
 *       Retrieves all active vendor listings with optional filtering and sorting.
 *       This is a public endpoint that anyone can access to see available orders.
 *     tags: [Listings]
 *     parameters:
 *       - in: query
 *         name: orderType
 *         schema:
 *           type: string
 *           enum: [BUY, SELL]
 *         description: Filter by order type (BUY or SELL)
 *       - in: query
 *         name: minRate
 *         schema:
 *           type: number
 *         description: Minimum rate filter
 *       - in: query
 *         name: maxRate
 *         schema:
 *           type: number
 *         description: Maximum rate filter
 *       - in: query
 *         name: minAmount
 *         schema:
 *           type: number
 *         description: Minimum amount filter (NGN)
 *       - in: query
 *         name: maxAmount
 *         schema:
 *           type: number
 *         description: Maximum amount filter (NGN)
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [rate, created, reputation]
 *         description: Sort listings by field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Listings retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Listing'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// GET /api/listings - Get all listings (public)
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      orderType,
      minRate,
      maxRate,
      minAmount,
      maxAmount,
      sortBy,
      sortOrder
    } = req.query;

    const filters: any = {};
    if (orderType) filters.orderType = orderType as 'BUY' | 'SELL';
    if (minRate) filters.minRate = parseFloat(minRate as string);
    if (maxRate) filters.maxRate = parseFloat(maxRate as string);
    if (minAmount) filters.minAmount = parseFloat(minAmount as string);
    if (maxAmount) filters.maxAmount = parseFloat(maxAmount as string);
    if (sortBy) filters.sortBy = sortBy as 'rate' | 'created' | 'reputation';
    if (sortOrder) filters.sortOrder = sortOrder as 'asc' | 'desc';

    const listings = await ListingService.getAllListings(filters);

    res.json({
      success: true,
      data: listings,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/listings:
 *   post:
 *     summary: Create a new listing (vendors only)
 *     description: |
 *       Creates a new buy or sell listing for authenticated vendors.
 *       Vendor must have at least one active bank account and rate must be within allowed limits.
 *     tags: [Listings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orderType
 *               - rate
 *               - minAmount
 *               - maxAmount
 *             properties:
 *               orderType:
 *                 type: string
 *                 enum: [BUY, SELL]
 *                 description: Type of order (BUY or SELL)
 *                 example: "BUY"
 *               rate:
 *                 type: number
 *                 description: Exchange rate (USD to NGN)
 *                 example: 1580.50
 *               minAmount:
 *                 type: number
 *                 description: Minimum transaction amount (NGN)
 *                 example: 50000
 *               maxAmount:
 *                 type: number
 *                 description: Maximum transaction amount (NGN)
 *                 example: 500000
 *     responses:
 *       201:
 *         description: Listing created successfully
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
 *                   example: "Listing created successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Listing'
 *       400:
 *         description: Validation errors or missing bank account
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - user is not a vendor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// POST /api/listings - Create new listing (authenticated vendors only)
router.post('/', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;
    const { orderType, rate, minAmount, maxAmount } = req.body;

    // Check if user is a vendor
    const vendor = await VendorService.getVendorByUserId(userId);
    if (!vendor) {
      const error = new Error('Only vendors can create listings') as AppError;
      error.statusCode = 403;
      return next(error);
    }

    // Validate required fields
    if (!orderType || !rate || !minAmount || !maxAmount) {
      const error = new Error('Order type, rate, min amount, and max amount are required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    // Validate numeric fields
    if (isNaN(rate) || isNaN(minAmount) || isNaN(maxAmount)) {
      const error = new Error('Rate, min amount, and max amount must be valid numbers') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    // Validate order type
    if (!['BUY', 'SELL'].includes(orderType)) {
      const error = new Error('Order type must be BUY or SELL') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const listing = await ListingService.createListing(vendor.id, {
      orderType: orderType as 'BUY' | 'SELL',
      rate: parseFloat(rate),
      minAmount: parseFloat(minAmount),
      maxAmount: parseFloat(maxAmount),
    });

    res.status(201).json({
      success: true,
      message: 'Listing created successfully',
      data: listing,
    });
  } catch (error: any) {
    if (error.message.includes('not found') || 
        error.message.includes('not active') ||
        error.message.includes('bank account') ||
        error.message.includes('wallet address') ||
        error.message.includes('Rate too') ||
        error.message.includes('amount')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/listings/{id}:
 *   get:
 *     summary: Get a specific listing by ID
 *     description: Retrieves detailed information about a specific listing
 *     tags: [Listings]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Listing ID
 *     responses:
 *       200:
 *         description: Listing retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Listing'
 *       404:
 *         description: Listing not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// GET /api/listings/:id - Get listing by ID (public)
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const listing = await ListingService.getListingById(id);

    res.json({
      success: true,
      data: listing,
    });
  } catch (error: any) {
    if (error.message === 'Listing not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/listings/{id}:
 *   put:
 *     summary: Update a listing (vendor only)
 *     description: Updates a listing owned by the authenticated vendor
 *     tags: [Listings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Listing ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rate:
 *                 type: number
 *                 description: Exchange rate (USD to NGN)
 *                 example: 1590.00
 *               minAmount:
 *                 type: number
 *                 description: Minimum transaction amount (NGN)
 *                 example: 60000
 *               maxAmount:
 *                 type: number
 *                 description: Maximum transaction amount (NGN)
 *                 example: 600000
 *               isActive:
 *                 type: boolean
 *                 description: Whether the listing is active
 *                 example: true
 *     responses:
 *       200:
 *         description: Listing updated successfully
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
 *                   example: "Listing updated successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Listing'
 *       400:
 *         description: Validation errors
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - not listing owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Listing not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// PUT /api/listings/:id - Update listing (authenticated vendor only)
router.put('/:id', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;
    const { rate, minAmount, maxAmount, isActive } = req.body;

    // Check if user is a vendor
    const vendor = await VendorService.getVendorByUserId(userId);
    if (!vendor) {
      const error = new Error('Only vendors can update listings') as AppError;
      error.statusCode = 403;
      return next(error);
    }

    const updateData: any = {};
    if (rate !== undefined) updateData.rate = parseFloat(rate);
    if (minAmount !== undefined) updateData.minAmount = parseFloat(minAmount);
    if (maxAmount !== undefined) updateData.maxAmount = parseFloat(maxAmount);
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    const listing = await ListingService.updateListing(id, vendor.id, updateData);

    res.json({
      success: true,
      message: 'Listing updated successfully',
      data: listing,
    });
  } catch (error: any) {
    if (error.message === 'Listing not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    if (error.message === 'Unauthorized to update this listing') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 403;
      return next(appError);
    }
    if (error.message.includes('Rate too') || error.message.includes('amount')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/listings/{id}:
 *   delete:
 *     summary: Delete a listing (vendor only)
 *     description: Deletes a listing owned by the authenticated vendor
 *     tags: [Listings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Listing ID
 *     responses:
 *       200:
 *         description: Listing deleted successfully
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
 *                   example: "Listing deleted successfully"
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - not listing owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Listing not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// DELETE /api/listings/:id - Delete listing (authenticated vendor only)
router.delete('/:id', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;

    // Check if user is a vendor
    const vendor = await VendorService.getVendorByUserId(userId);
    if (!vendor) {
      const error = new Error('Only vendors can delete listings') as AppError;
      error.statusCode = 403;
      return next(error);
    }

    const result = await ListingService.deleteListing(id, vendor.id);

    res.json({
      success: true,
      message: result.message,
    });
  } catch (error: any) {
    if (error.message === 'Listing not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    if (error.message === 'Unauthorized to delete this listing') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 403;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/listings/vendor/{vendorId}:
 *   get:
 *     summary: Get all listings for a specific vendor
 *     description: Retrieves all listings created by a specific vendor
 *     tags: [Listings]
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *         description: Vendor ID
 *     responses:
 *       200:
 *         description: Vendor listings retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Listing'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// GET /api/listings/vendor/:vendorId - Get vendor's listings (public)
router.get('/vendor/:vendorId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { vendorId } = req.params;
    const listings = await ListingService.getVendorListings(vendorId);

    res.json({
      success: true,
      data: listings,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/listings/my/listings:
 *   get:
 *     summary: Get current vendor's listings
 *     description: Retrieves all listings created by the authenticated vendor
 *     tags: [Listings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current vendor's listings retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Listing'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - user is not a vendor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// GET /api/listings/my/listings - Get current vendor's listings (authenticated vendor only)
router.get('/my/listings', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;

    // Check if user is a vendor
    const vendor = await VendorService.getVendorByUserId(userId);
    if (!vendor) {
      const error = new Error('Only vendors can view their listings') as AppError;
      error.statusCode = 403;
      return next(error);
    }

    const listings = await ListingService.getVendorListings(vendor.id);

    res.json({
      success: true,
      data: listings,
    });
  } catch (error) {
    next(error);
  }
});

export default router; 