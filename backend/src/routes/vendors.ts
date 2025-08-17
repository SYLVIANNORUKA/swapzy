import { Router } from 'express';
import { VendorService } from '../services/vendorService';
import { authenticateToken, optionalAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const router = Router();

/**
 * @swagger
 * /api/vendors/become:
 *   post:
 *     summary: Become a vendor with Paystack integration
 *     description: |
 *       Creates Paystack customer and dedicated account for the authenticated user,
 *       and immediately creates a vendor profile with the account details.
 *       This creates a complete vendor setup in one step.
 *       
 *       **Requirements:**
 *       - User must have a verified phone number in their profile
 *       - User must not already have Paystack integration
 *       - User must not already have a vendor profile
 *     tags: [Vendors]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Successfully became a vendor with Paystack integration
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
 *                   example: "Successfully became a vendor with Paystack integration"
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *                     vendor:
 *                       $ref: '#/components/schemas/Vendor'
 *                     paystackCustomer:
 *                       $ref: '#/components/schemas/PaystackCustomer'
 *                     dedicatedAccount:
 *                       $ref: '#/components/schemas/DedicatedAccount'
 *       400:
 *         description: Bad request - Missing requirements or user already has vendor profile/integration
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             examples:
 *               missingPhone:
 *                 summary: Phone number required
 *                 value:
 *                   success: false
 *                   message: "Phone number is required to become a vendor. Please update your profile with a valid phone number."
 *                   statusCode: 400
 *               alreadyVendor:
 *                 summary: User already has vendor profile
 *                 value:
 *                   success: false
 *                   message: "User already has a vendor profile"
 *                   statusCode: 400
 *               alreadyIntegration:
 *                 summary: User already has Paystack integration
 *                 value:
 *                   success: false
 *                   message: "User already has Paystack integration"
 *                   statusCode: 400
 *       401:
 *         description: Unauthorized - Invalid or missing authentication token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error - Failed to create Paystack customer or account
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// POST /api/vendors/become - Become a vendor with Paystack integration (authenticated)
router.post('/become', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;

    const result = await VendorService.becomeVendor(userId);

    res.status(201).json({
      success: true,
      message: 'Successfully became a vendor with Paystack integration',
      data: result,
    });
  } catch (error: any) {
    if (error.message === 'User already has a vendor profile' || 
        error.message === 'User already has Paystack integration' ||
        error.message === 'User not found' ||
        error.message.includes('Phone number is required')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    next(error);
  }
});

// GET /api/vendors - Get all vendors (public)
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      search,
      minRate,
      maxRate,
      minAmount,
      maxAmount,
      sortBy,
      sortOrder
    } = req.query;

    const query: any = {};
    if (search) query.search = search as string;
    if (minRate) query.minRate = parseFloat(minRate as string);
    if (maxRate) query.maxRate = parseFloat(maxRate as string);
    if (minAmount) query.minAmount = parseFloat(minAmount as string);
    if (maxAmount) query.maxAmount = parseFloat(maxAmount as string);
    if (sortBy) query.sortBy = sortBy as 'reputation' | 'rate' | 'transactions';
    if (sortOrder) query.sortOrder = sortOrder as 'asc' | 'desc';

    const vendors = Object.keys(query).length > 0 
      ? await VendorService.searchVendors(query)
      : await VendorService.getAllVendors();

    res.json({
      success: true,
      data: vendors,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/vendors/:id - Get vendor by ID (public)
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const vendor = await VendorService.getVendorById(id);

    res.json({
      success: true,
      data: vendor,
    });
  } catch (error: any) {
    if (error.message === 'Vendor not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    next(error);
  }
});


// PUT /api/vendors/:id - Update vendor profile (authenticated)
router.put('/:id', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;
    const { businessName, strkRatePerNaira, minAmount, maxAmount } = req.body;

    // Check if vendor exists and belongs to the user
    const existingVendor = await VendorService.getVendorById(id);
    if (existingVendor.userId !== userId) {
      const error = new Error('Unauthorized to update this vendor profile') as AppError;
      error.statusCode = 403;
      return next(error);
    }

    const updateData: any = {};
    if (businessName) updateData.businessName = businessName;
    if (strkRatePerNaira) updateData.strkRatePerNaira = parseFloat(strkRatePerNaira);
    if (minAmount) updateData.minAmount = parseFloat(minAmount);
    if (maxAmount) updateData.maxAmount = parseFloat(maxAmount);

    // Validate amounts if provided
    if (updateData.minAmount && updateData.maxAmount && updateData.minAmount >= updateData.maxAmount) {
      const error = new Error('Min amount must be less than max amount') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const vendor = await VendorService.updateVendor(id, updateData);

    res.json({
      success: true,
      message: 'Vendor profile updated successfully',
      data: vendor,
    });
  } catch (error: any) {
    if (error.message === 'Vendor not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    next(error);
  }
});

// GET /api/vendors/user/profile - Get current user's vendor profile (authenticated)
router.get('/user/profile', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;
    const vendor = await VendorService.getVendorByUserId(userId);

    if (!vendor) {
      const error = new Error('Vendor profile not found') as AppError;
      error.statusCode = 404;
      return next(error);
    }

    res.json({
      success: true,
      data: vendor,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/vendors/user/status - Check if current user is a vendor (authenticated)
/**
 * @swagger
 * /api/vendors/user/status:
 *   get:
 *     summary: Check current user's vendor status
 *     description: |
 *       Returns comprehensive information about the user's vendor status including:
 *       - Whether user is marked as vendor
 *       - Paystack integration status 
 *       - Vendor profile completion status
 *       - User and vendor details
 *     tags: [Vendors]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Vendor status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/VendorStatusResponse'
 *             examples:
 *               regularUser:
 *                 summary: Regular user (not a vendor)
 *                 value:
 *                   success: true
 *                   data:
 *                     isVendor: false
 *                     hasPaystackIntegration: false
 *                     hasVendorProfile: false
 *                     user:
 *                       id: "user123"
 *                       email: "user@example.com"
 *                       fullName: "John Doe"
 *                       isVendor: false
 *                       paystackCustomerId: null
 *                       paystackCustomerCode: null
 *                     vendor: null
 *               vendorWithoutProfile:
 *                 summary: User with Paystack integration but no vendor profile
 *                 value:
 *                   success: true
 *                   data:
 *                     isVendor: true
 *                     hasPaystackIntegration: true
 *                     hasVendorProfile: false
 *                     user:
 *                       id: "user123"
 *                       email: "vendor@example.com"
 *                       fullName: "Jane Vendor"
 *                       isVendor: true
 *                       paystackCustomerId: 481193
 *                       paystackCustomerCode: "CUS_xnxdt6s1zg1f4nx"
 *                     vendor: null
 *               completeVendor:
 *                 summary: Complete vendor with profile
 *                 value:
 *                   success: true
 *                   data:
 *                     isVendor: true
 *                     hasPaystackIntegration: true
 *                     hasVendorProfile: true
 *                     user:
 *                       id: "user123"
 *                       email: "vendor@example.com"
 *                       fullName: "Jane Vendor"
 *                       isVendor: true
 *                       paystackCustomerId: 481193
 *                       paystackCustomerCode: "CUS_xnxdt6s1zg1f4nx"
 *                     vendor:
 *                       id: "vendor123"
 *                       businessName: "Jane's STRK Exchange"
 *                       strkRatePerNaira: 850.5
 *                       minAmount: 100
 *                       maxAmount: 10000
 *                       approvalStatus: "APPROVED"
 *                       reputationScore: 4.8
 *                       totalTransactions: 15
 *       401:
 *         description: Unauthorized - Invalid or missing authentication token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: User not found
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
router.get('/user/status', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;
    
    // Get user details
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
      const error = new Error('User not found') as AppError;
      error.statusCode = 404;
      return next(error);
    }

    // Check if user has a vendor profile
    const vendor = await VendorService.getVendorByUserId(userId);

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
  } catch (error) {
    next(error);
  }
});

export default router; 