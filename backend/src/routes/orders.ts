import { Router } from 'express';
import { OrderService } from '../services/orderService';
import { VendorService } from '../services/vendorService';
import { authenticateToken } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { Request, Response, NextFunction } from 'express';

const router = Router();

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new order (sell STRK USDT)
 *     description: |
 *       Creates a new order for selling STRK USDT. The user must have:
 *       - A valid wallet address set in their profile
 *       - At least one active bank account added to their profile
 *       - The specified bank account must be one of their own active accounts
 *       - Amount within listing limits
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - listingId
 *               - amountStrk
 *               - userBankAccountId
 *             properties:
 *               listingId:
 *                 type: string
 *                 description: ID of the listing to trade with
 *                 example: "clxxxxx"
 *               amountStrk:
 *                 type: number
 *                 description: Amount of STRK USDT to sell
 *                 example: 100.5
 *               userBankAccountId:
 *                 type: string
 *                 description: User's bank account ID to receive NGN (must be one of user's own accounts)
 *                 example: "clyyyyy"
 *     responses:
 *       201:
 *         description: Order created successfully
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
 *                   example: "Order created successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     transaction:
 *                       $ref: '#/components/schemas/Transaction'
 *                     vendorAccount:
 *                       type: object
 *                       properties:
 *                         accountNumber:
 *                           type: string
 *                         accountName:
 *                           type: string
 *                         bankName:
 *                           type: string
 *                     expiryTime:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Validation errors
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             examples:
 *               noBankAccount:
 *                 summary: User has no bank accounts
 *                 value:
 *                   success: false
 *                   message: "You must add a bank account before placing orders. Please add your bank account details first."
 *                   statusCode: 400
 *               invalidBankAccount:
 *                 summary: Invalid bank account selected
 *                 value:
 *                   success: false
 *                   message: "Invalid bank account selected. Please choose one of your active bank accounts."
 *                   statusCode: 400
 *               noWalletAddress:
 *                 summary: Wallet address not set
 *                 value:
 *                   success: false
 *                   message: "You must set your wallet address before placing orders"
 *                   statusCode: 400
 *               amountTooLow:
 *                 summary: Amount below minimum
 *                 value:
 *                   success: false
 *                   message: "Minimum amount is ₦50,000"
 *                   statusCode: 400
 *               ownListing:
 *                 summary: Vendor trying to place order on own listing
 *                 value:
 *                   success: false
 *                   message: "You cannot place orders on your own listings"
 *                   statusCode: 400
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Listing not found
 */
router.post('/', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;
    const { listingId, amountStrk, userBankAccountId } = req.body;

    // Validate required fields
    if (!listingId || !amountStrk || !userBankAccountId) {
      const error = new Error('Listing ID, amount, and bank account are required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    // Validate amount is a positive number
    if (isNaN(amountStrk) || amountStrk <= 0) {
      const error = new Error('Amount must be a positive number') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const result = await OrderService.createOrder(userId, {
      listingId,
      amountStrk: parseFloat(amountStrk),
      userBankAccountId,
    });

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: result,
    });
  } catch (error: any) {
    if (error.message.includes('not found') ||
        error.message.includes('wallet address') ||
        error.message.includes('bank account') ||
        error.message.includes('amount') ||
        error.message.includes('inactive') ||
        error.message.includes('cannot place orders on your own listings')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Get order details
 *     description: Get detailed information about a specific order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Order retrieved successfully
 *       404:
 *         description: Order not found
 *       403:
 *         description: Access denied
 */
router.get('/:id', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;

    const order = await OrderService.getOrderById(id, userId);

    res.json({
      success: true,
      data: order,
    });
  } catch (error: any) {
    if (error.message === 'Order not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/orders/{id}/status:
 *   get:
 *     summary: Get order status (for polling)
 *     description: |
 *       Get minimal order status information optimized for frontend polling.
 *       This endpoint is designed to be called every 3-5 seconds to check order progress.
 *       
 *       **Order Status Flow:**
 *       - PENDING → Waiting for payment
 *       - PAYMENT_CONFIRMED → Payment received, send STRK now
 *       - STRK_CONFIRMED → STRK received, processing transfer
 *       - COMPLETED → Order completed successfully
 *       - CANCELLED → Order cancelled (payment mismatch or other issues)
 *       - EXPIRED → Order expired (15-minute timeout)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Order status retrieved successfully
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
 *                     orderId:
 *                       type: string
 *                       example: "clm123xyz"
 *                     status:
 *                       type: string
 *                       enum: [PENDING, PAYMENT_CONFIRMED, STRK_CONFIRMED, COMPLETED, CANCELLED, EXPIRED]
 *                       example: "PAYMENT_CONFIRMED"
 *                     nextAction:
 *                       type: string
 *                       description: What user should do next
 *                       example: "Send STRK USDT to complete the order"
 *                     redirectTo:
 *                       type: string
 *                       description: Where frontend should redirect
 *                       example: "send-strk"
 *                     vendorWallet:
 *                       type: string
 *                       description: Vendor's wallet address (when payment confirmed)
 *                       example: "0x1234...5678"
 *                     expiresAt:
 *                       type: string
 *                       format: date-time
 *                       description: When the order expires
 *             examples:
 *               pending:
 *                 summary: Order pending payment
 *                 value:
 *                   success: true
 *                   data:
 *                     orderId: "clm123xyz"
 *                     status: "PENDING"
 *                     nextAction: "Transfer NGN to vendor account"
 *                     redirectTo: "payment-pending"
 *                     expiresAt: "2023-07-15T18:30:00Z"
 *               paymentConfirmed:
 *                 summary: Payment confirmed, ready to send STRK
 *                 value:
 *                   success: true
 *                   data:
 *                     orderId: "clm123xyz"
 *                     status: "PAYMENT_CONFIRMED"
 *                     nextAction: "Send STRK USDT to complete the order"
 *                     redirectTo: "send-strk"
 *                     vendorWallet: "0x1234567890abcdef"
 *                     expiresAt: "2023-07-15T18:30:00Z"
 *               cancelled:
 *                 summary: Order cancelled
 *                 value:
 *                   success: true
 *                   data:
 *                     orderId: "clm123xyz"
 *                     status: "CANCELLED"
 *                     nextAction: "Create a new order"
 *                     redirectTo: "listings"
 *       404:
 *         description: Order not found
 *       403:
 *         description: Access denied
 */
router.get('/:id/status', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;

    const order = await OrderService.getOrderById(id, userId);

    // Determine next action and redirect based on status
    let nextAction = '';
    let redirectTo = '';
    let vendorWallet = undefined;

    switch (order.status) {
      case 'PENDING':
        nextAction = 'Transfer NGN to vendor account';
        redirectTo = 'payment-pending';
        break;
      case 'PAYMENT_CONFIRMED':
        nextAction = 'Send STRK USDT to complete the order';
        redirectTo = 'send-strk';
        vendorWallet = order.vendor.user.walletAddress;
        break;
      case 'STRK_PENDING':
        nextAction = 'Transaction verified, processing transfer...';
        redirectTo = 'processing';
        break;
      case 'STRK_CONFIRMED':
        nextAction = 'Order being processed';
        redirectTo = 'processing';
        break;
      case 'COMPLETED':
        nextAction = 'Order completed successfully';
        redirectTo = 'completed';
        break;
      case 'CANCELLED':
        nextAction = 'Create a new order';
        redirectTo = 'listings';
        break;
      case 'EXPIRED':
        nextAction = 'Create a new order';
        redirectTo = 'listings';
        break;
      default:
        nextAction = 'Check order details';
        redirectTo = 'order-details';
    }

    res.json({
      success: true,
      data: {
        orderId: order.id,
        status: order.status,
        nextAction,
        redirectTo,
        vendorWallet,
        amountStrk: order.amountStrk, // Add USDT amount
        expiresAt: order.paymentExpiresAt,
      },
    });
  } catch (error: any) {
    if (error.message === 'Order not found') {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/orders/my/orders:
 *   get:
 *     summary: Get user's orders
 *     description: Get all orders for the authenticated user
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 */
router.get('/my/orders', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;
    const orders = await OrderService.getUserOrders(userId);

    res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/orders/vendor/orders:
 *   get:
 *     summary: Get vendor's orders
 *     description: Get all orders for the authenticated vendor
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Vendor orders retrieved successfully
 *       403:
 *         description: User is not a vendor
 */
router.get('/vendor/orders', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;

    // Check if user is a vendor
    const vendor = await VendorService.getVendorByUserId(userId);
    if (!vendor) {
      const error = new Error('Only vendors can view vendor orders') as AppError;
      error.statusCode = 403;
      return next(error);
    }

    const orders = await OrderService.getVendorOrders(vendor.id);

    res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/orders/{id}/submit-hash:
 *   post:
 *     summary: Submit STRK transaction hash and verify immediately
 *     description: |
 *       Submit the transaction hash after sending STRK USDT. The transaction will be verified 
 *       immediately on Starknet before returning a response. If verification fails, you'll get 
 *       an error and can submit a different hash. Upon successful verification, the order will 
 *       be processed and completed automatically.
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - transactionHash
 *             properties:
 *               transactionHash:
 *                 type: string
 *                 description: Starknet transaction hash
 *                 example: "0x123456789abcdef..."
 *     responses:
 *       200:
 *         description: Transaction verified and order completed successfully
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
 *                   example: "Transaction hash submitted successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Transaction'
 *       400:
 *         description: Invalid request, order state, or transaction verification failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             examples:
 *               verificationFailed:
 *                 summary: Transaction verification failed
 *                 value:
 *                   success: false
 *                   message: "Transaction verification failed: Invalid transaction"
 *                   statusCode: 400
 *               missingHash:
 *                 summary: Transaction hash required
 *                 value:
 *                   success: false
 *                   message: "Transaction hash is required"
 *                   statusCode: 400
 *               orderCompleted:
 *                 summary: Order already completed
 *                 value:
 *                   success: false
 *                   message: "This order has already been completed successfully. No further action is required."
 *                   statusCode: 400
 *       403:
 *         description: Access denied or wrong order state
 *       404:
 *         description: Order not found
 */
router.post('/:id/submit-hash', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;
    const { transactionHash } = req.body;

    if (!transactionHash) {
      const error = new Error('Transaction hash is required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const updatedOrder = await OrderService.submitStrkTransactionHash(id, transactionHash, userId);

    res.json({
      success: true,
      message: 'Transaction hash submitted successfully',
      data: updatedOrder,
    });
  } catch (error: any) {
    if (error.message.includes('not found')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    if (error.message.includes('state') || error.message.includes('Only') || error.message.includes('Cannot submit transaction hash')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 403;
      return next(appError);
    }
    if (error.message.includes('already been completed')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    if (error.message.includes('verification failed') || error.message.includes('Missing wallet addresses')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    next(error);
  }
});

/**
 * @swagger
 * /api/orders/{id}/status:
 *   put:
 *     summary: Update order status
 *     description: Update the status of an order (vendor or admin only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, PAYMENT_PENDING, PAYMENT_CONFIRMED, STRK_PENDING, STRK_CONFIRMED, COMPLETED, CANCELLED, EXPIRED]
 *                 description: New order status
 *     responses:
 *       200:
 *         description: Order status updated successfully
 *       400:
 *         description: Invalid status
 *       403:
 *         description: Access denied
 *       404:
 *         description: Order not found
 */
router.put('/:id/status', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;
    const { status } = req.body;

    const validStatuses = ['PENDING', 'PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'STRK_PENDING', 'STRK_CONFIRMED', 'COMPLETED', 'CANCELLED', 'EXPIRED'];
    
    if (!status || !validStatuses.includes(status)) {
      const error = new Error('Valid status is required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const updatedOrder = await OrderService.updateOrderStatus(id, status, userId);

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: updatedOrder,
    });
  } catch (error: any) {
    if (error.message.includes('not found')) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    next(error);
  }
});

export default router; 