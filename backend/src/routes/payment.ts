import { Router } from 'express';
import { PaystackService } from '../services/paystackService';
import { AppError } from '../middleware/errorHandler';
import { Request, Response, NextFunction } from 'express';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// POST /api/payment/webhook - Paystack webhook handler
router.post('/webhook', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = req.headers['x-paystack-signature'] as string;
    const payload = req.body;

    if (!signature) {
      const error = new Error('Missing webhook signature') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    await PaystackService.handleWebhook(payload, signature);

    res.status(200).json({
      success: true,
      message: 'Webhook processed successfully',
    });
  } catch (error: any) {
    console.error('Webhook error:', error);
    const appError = new Error(error.message || 'Webhook processing failed') as AppError;
    appError.statusCode = 400;
    next(appError);
  }
});

// GET /api/payment/status/:reference - Check payment status
router.get('/status/:reference', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reference } = req.params;

    if (!reference) {
      const error = new Error('Payment reference is required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const status = await PaystackService.getTransactionStatus(reference);

    res.json({
      success: true,
      data: status,
    });
  } catch (error: any) {
    if (error.message.includes('not found')) {
      const appError = new Error('Payment not found') as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    next(error);
  }
});

// POST /api/payment/verify - Verify payment transaction
router.post('/verify', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reference } = req.body;

    if (!reference) {
      const error = new Error('Payment reference is required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const paymentData = await PaystackService.verifyPayment(reference);

    res.json({
      success: true,
      message: 'Payment verified successfully',
      data: paymentData,
    });
  } catch (error: any) {
    if (error.message.includes('not found')) {
      const appError = new Error('Payment not found') as AppError;
      appError.statusCode = 404;
      return next(appError);
    }
    next(error);
  }
});

// POST /api/payment/virtual-account - Generate virtual account
router.post('/virtual-account', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { transactionId, amount, customerEmail, metadata } = req.body;

    if (!transactionId || !amount || !customerEmail) {
      const error = new Error('Transaction ID, amount, and customer email are required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    if (amount <= 0) {
      const error = new Error('Amount must be greater than zero') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const virtualAccount = await PaystackService.generateVirtualAccount(
      transactionId,
      amount,
      customerEmail,
      metadata
    );

    res.status(201).json({
      success: true,
      message: 'Virtual account generated successfully',
      data: virtualAccount,
    });
  } catch (error: any) {
    const appError = new Error(error.message || 'Failed to generate virtual account') as AppError;
    appError.statusCode = 400;
    next(appError);
  }
});

// POST /api/payment/transfer - Initiate transfer to bank account
router.post('/transfer', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { 
      accountNumber, 
      bankCode, 
      accountName, 
      amount, 
      reference, 
      reason 
    } = req.body;

    if (!accountNumber || !bankCode || !accountName || !amount || !reference) {
      const error = new Error('Account number, bank code, account name, amount, and reference are required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    if (amount <= 0) {
      const error = new Error('Amount must be greater than zero') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    // Create transfer recipient
    const recipientCode = await PaystackService.createTransferRecipient(
      accountNumber,
      bankCode,
      accountName
    );

    // Initiate transfer
    const transfer = await PaystackService.initiateTransfer(
      recipientCode,
      amount,
      reference,
      reason || 'Payment transfer'
    );

    res.status(201).json({
      success: true,
      message: 'Transfer initiated successfully',
      data: transfer,
    });
  } catch (error: any) {
    const appError = new Error(error.message || 'Failed to initiate transfer') as AppError;
    appError.statusCode = 400;
    next(appError);
  }
});

// GET /api/payment/banks - List available banks
router.get('/banks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const banks = await PaystackService.listBanks();

    res.json({
      success: true,
      data: banks,
    });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/payment/resolve-account - Resolve account number
router.post('/resolve-account', authenticateToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { accountNumber, bankCode } = req.body;

    if (!accountNumber || !bankCode) {
      const error = new Error('Account number and bank code are required') as AppError;
      error.statusCode = 400;
      return next(error);
    }

    const accountInfo = await PaystackService.resolveAccountNumber(accountNumber, bankCode);

    res.json({
      success: true,
      message: 'Account resolved successfully',
      data: accountInfo,
    });
  } catch (error: any) {
    if (error.message.includes('Could not resolve')) {
      const appError = new Error('Account number could not be resolved') as AppError;
      appError.statusCode = 400;
      return next(appError);
    }
    next(error);
  }
});

export default router; 