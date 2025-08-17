import { Router } from 'express';
import { AccountService } from '../services/accountService';
import { authenticateToken } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { Request, Response, NextFunction } from 'express';

const router = Router();

/**
 * @swagger
 * /api/accounts/banks:
 *   get:
 *     summary: Get list of available banks
 *     description: Retrieves list of Nigerian banks supported by Paystack
 *     tags: [Accounts]
 *     responses:
 *       200:
 *         description: Banks retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       code:
 *                         type: string
 *                         description: Bank code
 *                         example: "044"
 *                       name:
 *                         type: string
 *                         description: Bank name
 *                         example: "Access Bank"
 *                       slug:
 *                         type: string
 *                         description: Bank slug
 *                         example: "access-bank"
 *       500:
 *         description: Failed to fetch banks
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// GET /api/accounts/banks - Get available banks (public)
router.get('/banks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const banks = await AccountService.getBanks();

    res.json({
      success: true,
      data: banks,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/accounts/resolve:
 *   post:
 *     summary: Resolve account number
 *     description: Validates account number and bank code using Paystack API
 *     tags: [Accounts]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - accountNumber
 *               - bankCode
 *             properties:
 *               accountNumber:
 *                 type: string
 *                 description: Account number to validate
 *                 example: "1234567890"
 *               bankCode:
 *                 type: string
 *                 description: Bank code
 *                 example: "044"
 *     responses:
 *       200:
 *         description: Account resolved successfully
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
 *                     account_number:
 *                       type: string
 *                       example: "1234567890"
 *                     account_name:
 *                       type: string
 *                       example: "JOHN DOE"
 *                     bank_id:
 *                       type: integer
 *                       example: 44
 *       400:
 *         description: Invalid account details or missing parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Failed to resolve account
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// POST /api/accounts/resolve - Resolve account number (public)
router.post('/resolve', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { accountNumber, bankCode } = req.body;

    if (!accountNumber || !bankCode) {
      const error = new Error('Account number and bank code are required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const accountDetails = await AccountService.resolveAccountNumber(accountNumber, bankCode);

    res.json({
      success: true,
      data: accountDetails,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/accounts:
 *   get:
 *     summary: Get user's bank accounts
 *     description: Retrieves all active bank accounts for the authenticated user
 *     tags: [Accounts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User accounts retrieved successfully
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
 *                     $ref: '#/components/schemas/UserAccount'
 *       401:
 *         description: Unauthorized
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
// GET /api/accounts - Get user's accounts (authenticated)
router.get('/', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;
    const accounts = await AccountService.getUserAccounts(userId);

    res.json({
      success: true,
      data: accounts,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/accounts:
 *   post:
 *     summary: Add a new bank account
 *     description: |
 *       Adds a new bank account for the authenticated user.
 *       Regular users can have 1 account, vendors can have 2 accounts.
 *       Account details are validated using Paystack before saving.
 *     tags: [Accounts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - accountNumber
 *               - bankCode
 *               - accountType
 *             properties:
 *               accountNumber:
 *                 type: string
 *                 description: Account number
 *                 example: "1234567890"
 *               bankCode:
 *                 type: string
 *                 description: Bank code
 *                 example: "044"
 *               accountType:
 *                 type: string
 *                 enum: [PERSONAL, BUSINESS]
 *                 description: Account type
 *                 example: "PERSONAL"
 *               isDefault:
 *                 type: boolean
 *                 description: Set as default account
 *                 example: false
 *     responses:
 *       201:
 *         description: Account added successfully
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
 *                   example: "Account added successfully"
 *                 data:
 *                   $ref: '#/components/schemas/UserAccount'
 *       400:
 *         description: Validation errors or account limit exceeded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             examples:
 *               limitExceeded:
 *                 summary: Account limit exceeded
 *                 value:
 *                   success: false
 *                   message: "Maximum 1 account allowed for users"
 *                   statusCode: 400
 *               invalidAccount:
 *                 summary: Invalid account details
 *                 value:
 *                   success: false
 *                   message: "Invalid account details. Please check account number and bank code."
 *                   statusCode: 400
 *               duplicateAccount:
 *                 summary: Account already exists
 *                 value:
 *                   success: false
 *                   message: "Account number already exists for this user"
 *                   statusCode: 400
 *       401:
 *         description: Unauthorized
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
// POST /api/accounts - Create new account (authenticated)
router.post('/', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;
    const { accountNumber, bankCode, accountType, isDefault } = req.body;

    // Validate required fields
    if (!accountNumber || !bankCode || !accountType) {
      const error = new Error('Account number, bank code, and account type are required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    // Validate account type
    if (!['PERSONAL', 'BUSINESS'].includes(accountType)) {
      const error = new Error('Account type must be PERSONAL or BUSINESS') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const account = await AccountService.createAccount(userId, {
      accountName: '', // Will be filled by resolved account name
      accountNumber,
      bankCode,
      accountType: accountType as 'PERSONAL' | 'BUSINESS',
      isDefault: Boolean(isDefault),
    });

    res.status(201).json({
      success: true,
      message: 'Account added successfully',
      data: account,
    });
  } catch (error: any) {
    if (error.message.includes('Maximum') || 
        error.message.includes('Invalid account') ||
        error.message.includes('already exists') ||
        error.message.includes('User not found')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/accounts/{id}:
 *   put:
 *     summary: Update bank account
 *     description: Updates an existing bank account for the authenticated user
 *     tags: [Accounts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Account ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               accountNumber:
 *                 type: string
 *                 description: Account number
 *                 example: "0987654321"
 *               bankCode:
 *                 type: string
 *                 description: Bank code
 *                 example: "058"
 *               accountType:
 *                 type: string
 *                 enum: [PERSONAL, BUSINESS]
 *                 description: Account type
 *                 example: "BUSINESS"
 *               isDefault:
 *                 type: boolean
 *                 description: Set as default account
 *                 example: true
 *               isActive:
 *                 type: boolean
 *                 description: Account active status
 *                 example: true
 *     responses:
 *       200:
 *         description: Account updated successfully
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
 *                   example: "Account updated successfully"
 *                 data:
 *                   $ref: '#/components/schemas/UserAccount'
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
 *         description: Forbidden - not account owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Account not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// PUT /api/accounts/:id - Update account (authenticated)
router.put('/:id', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;
    const { accountNumber, bankCode, accountType, isDefault, isActive } = req.body;

    const updateData: any = {};
    if (accountNumber) updateData.accountNumber = accountNumber;
    if (bankCode) updateData.bankCode = bankCode;
    if (accountType) updateData.accountType = accountType as 'PERSONAL' | 'BUSINESS';
    if (isDefault !== undefined) updateData.isDefault = Boolean(isDefault);
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    const account = await AccountService.updateAccount(id, userId, updateData);

    res.json({
      success: true,
      message: 'Account updated successfully',
      data: account,
    });
  } catch (error: any) {
    if (error.message === 'Account not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    if (error.message === 'Unauthorized to update this account') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 403;
      return next(appError);
    }
    if (error.message.includes('Invalid account')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/accounts/{id}:
 *   delete:
 *     summary: Delete bank account
 *     description: Soft deletes a bank account for the authenticated user
 *     tags: [Accounts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Account ID
 *     responses:
 *       200:
 *         description: Account deleted successfully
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
 *                   example: "Account deleted successfully"
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - not account owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Account not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// DELETE /api/accounts/:id - Delete account (authenticated)
router.delete('/:id', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;

    const result = await AccountService.deleteAccount(id, userId);

    res.json({
      success: true,
      message: result.message,
    });
  } catch (error: any) {
    if (error.message === 'Account not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    if (error.message === 'Unauthorized to delete this account') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 403;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/accounts/{id}/set-default:
 *   put:
 *     summary: Set account as default
 *     description: Sets a specific account as the default account for the user
 *     tags: [Accounts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Account ID
 *     responses:
 *       200:
 *         description: Default account set successfully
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
 *                   example: "Default account set successfully"
 *                 data:
 *                   $ref: '#/components/schemas/UserAccount'
 *       400:
 *         description: Cannot set inactive account as default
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
 *         description: Forbidden - not account owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Account not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// PUT /api/accounts/:id/set-default - Set default account (authenticated)
router.put('/:id/set-default', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;

    const account = await AccountService.setDefaultAccount(id, userId);

    res.json({
      success: true,
      message: 'Default account set successfully',
      data: account,
    });
  } catch (error: any) {
    if (error.message === 'Account not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    if (error.message === 'Unauthorized to modify this account') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 403;
      return next(appError);
    }
    if (error.message === 'Cannot set inactive account as default') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    next(error);
  }
});

export default router; 