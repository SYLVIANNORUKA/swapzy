import { PrismaClient } from '@prisma/client';
import { PaystackService } from './paystackService';
import EmailService from './emailService';

const prisma = new PrismaClient();

export interface RefundData {
  transactionId: string;
  reason: 'PAYMENT_MISMATCH' | 'ORDER_EXPIRED' | 'MANUAL_CANCELLATION';
  amountToRefund: number;
  userBankAccountId: string;
}

export class RefundService {
  // Process automatic refund for cancelled orders
  static async processRefund(refundData: RefundData): Promise<any> {
    try {
      // Get transaction details
      const transaction = await prisma.transaction.findUnique({
        where: { id: refundData.transactionId },
        include: {
          seller: {
            include: {
              userAccounts: {
                where: {
                  id: refundData.userBankAccountId,
                  isActive: true,
                },
              },
            },
          },
          vendor: {
            include: {
              user: true,
            },
          },
        },
      });

      if (!transaction) {
        throw new Error('Transaction not found');
      }

      if (!transaction.seller) {
        throw new Error('Seller not found for transaction');
      }

      if (!transaction.seller.userAccounts || transaction.seller.userAccounts.length === 0) {
        throw new Error('User bank account not found or inactive');
      }

      const userBankAccount = transaction.seller.userAccounts[0];

      // Create transfer recipient for user's bank account
      const recipientCode = await PaystackService.createTransferRecipient(
        userBankAccount.accountNumber,
        userBankAccount.bankCode,
        userBankAccount.accountName
      );

      // Generate unique refund reference
      const refundReference = `refund_${transaction.id}_${Date.now()}`;

      // Initiate refund transfer
      const transferResult = await PaystackService.initiateTransfer(
        recipientCode,
        refundData.amountToRefund,
        refundReference,
        `Refund for cancelled order: ${refundData.reason}`
      );

      // Record refund in database
      const refund = await prisma.payment.create({
        data: {
          transactionId: transaction.id,
          paystackReference: refundReference,
          amount: -refundData.amountToRefund, // Negative amount for refunds
          currency: 'NGN',
          status: 'PENDING',
        },
      });

      // Update transaction with refund status
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          paymentReference: refundReference,
        },
      });

      // Send refund notification email
      await this.notifyUserOfRefund(transaction, refundData, transferResult);

      console.log(`Refund initiated for transaction ${transaction.id}: ₦${refundData.amountToRefund.toLocaleString()}`);

      return {
        refund,
        transferResult,
        refundReference,
      };
    } catch (error) {
      console.error('Error processing refund:', error);
      throw error;
    }
  }

  // Refund for payment amount mismatch
  static async refundPaymentMismatch(
    transactionId: string,
    paidAmount: number,
    userBankAccountId: string
  ): Promise<any> {
    return this.processRefund({
      transactionId,
      reason: 'PAYMENT_MISMATCH',
      amountToRefund: paidAmount,
      userBankAccountId,
    });
  }

  // Refund for expired orders
  static async refundExpiredOrder(
    transactionId: string,
    userBankAccountId: string
  ): Promise<any> {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
    });

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    return this.processRefund({
      transactionId,
      reason: 'ORDER_EXPIRED',
      amountToRefund: transaction.amountNgn,
      userBankAccountId,
    });
  }

  // Get user's bank account for refund (use the one from original order)
  static async getUserBankAccountForRefund(userId: string): Promise<string | null> {
    try {
      // Get user's default or first active account
      const account = await prisma.userAccount.findFirst({
        where: {
          userId,
          isActive: true,
        },
        orderBy: [
          { isDefault: 'desc' },
          { createdAt: 'desc' },
        ],
      });

      return account?.id || null;
    } catch (error) {
      console.error('Error getting user bank account for refund:', error);
      return null;
    }
  }

  // Notify user about refund
  private static async notifyUserOfRefund(
    transaction: any,
    refundData: RefundData,
    transferResult: any
  ): Promise<void> {
    try {
      const reasonText = {
        'PAYMENT_MISMATCH': 'payment amount mismatch',
        'ORDER_EXPIRED': 'order expiration',
        'MANUAL_CANCELLATION': 'manual cancellation',
      };

      const subject = `Refund Processed - Order ${transaction.id}`;
      const text = `
Your refund has been processed successfully.

Refund Details:
- Order ID: ${transaction.id}
- Refund Amount: ₦${refundData.amountToRefund.toLocaleString()}
- Reason: ${reasonText[refundData.reason]}
- Reference: ${transferResult.reference}

Your money will be credited to your bank account within 1-3 business days.

If you have any questions, please contact our support team.
      `;

      await EmailService.sendEmail(
        transaction.seller.email,
        subject,
        text
      );

      console.log(`Refund notification sent to: ${transaction.seller.email}`);
    } catch (error) {
      console.error('Failed to send refund notification:', error);
    }
  }

  // Handle refund webhook confirmations
  static async handleRefundWebhook(webhookData: any): Promise<void> {
    try {
      const { reference, status, amount } = webhookData;

      // Find the refund payment record
      const payment = await prisma.payment.findUnique({
        where: { paystackReference: reference },
      });

      if (!payment) {
        console.log(`No refund payment found for reference: ${reference}`);
        return;
      }

      // Update refund status
      const newStatus = status === 'success' ? 'PAID' : 'FAILED';
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: newStatus,
          paidAt: newStatus === 'PAID' ? new Date() : null,
        },
      });

      console.log(`Refund ${newStatus.toLowerCase()} for reference: ${reference}`);
    } catch (error) {
      console.error('Error handling refund webhook:', error);
    }
  }
} 