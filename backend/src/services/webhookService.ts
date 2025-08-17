import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { OrderService } from './orderService';
import { RefundService } from './refundService';
import EmailService from './emailService';

const prisma = new PrismaClient();

export interface PaystackWebhookEvent {
  event: string;
  data: {
    id: number;
    amount: number;
    currency: string;
    transaction_date: string;
    status: string;
    reference: string;
    domain: string;
    gateway_response: string;
    message: string;
    channel: string;
    ip_address: string;
    log: any;
    fees: number;
    authorization: {
      authorization_code: string;
      bin: string;
      last4: string;
      exp_month: string;
      exp_year: string;
      channel: string;
      card_type: string;
      bank: string;
      country_code: string;
      brand: string;
      reusable: boolean;
      signature: string;
    };
    customer: {
      id: number;
      first_name: string;
      last_name: string;
      email: string;
      customer_code: string;
      phone: string;
      metadata: any;
      risk_action: string;
    };
    metadata: any;
    dedicated_account?: {
      id: number;
      account_name: string;
      account_number: string;
      created_at: string;
      updated_at: string;
      currency: string;
      split_config: any;
      active: boolean;
      assigned: boolean;
      assignment: {
        assignee_id: number;
        assignee_type: string;
        assigned_at: string;
        integration: number;
      };
    };
  };
}

export class WebhookService {
  // Verify Paystack webhook signature
  static verifyWebhookSignature(payload: string, signature: string): boolean {
    try {
      const secret = process.env.PAYSTACK_SECRET_KEY;
      if (!secret) {
        console.error('PAYSTACK_SECRET_KEY not set');
        return false;
      }

      const hash = crypto
        .createHmac('sha512', secret)
        .update(payload, 'utf8')
        .digest('hex');

      return hash === signature;
    } catch (error) {
      console.error('Error verifying webhook signature:', error);
      return false;
    }
  }

  // Process Paystack webhook events
  static async processWebhookEvent(event: PaystackWebhookEvent): Promise<void> {
    try {
      console.log(`Processing webhook event: ${event.event}`);

      switch (event.event) {
        case 'dedicatedaccount.assign':
          await this.handleDedicatedAccountAssignment(event);
          break;
        case 'dedicatedaccount.assign.failed':
          await this.handleDedicatedAccountAssignmentFailed(event);
          break;
        case 'transfer.success':
          await this.handleTransferSuccess(event);
          break;
        case 'transfer.failed':
          await this.handleTransferFailed(event);
          break;
        case 'charge.success':
          await this.handleChargeSuccess(event);
          break;
        default:
          console.log(`Unhandled webhook event: ${event.event}`);
      }
    } catch (error) {
      console.error('Error processing webhook event:', error);
      throw error;
    }
  }

  // Handle successful payment to vendor's virtual account
  private static async handleChargeSuccess(event: PaystackWebhookEvent): Promise<void> {
    try {
      const { data } = event;
      const paidAmountNgn = data.amount / 100; // Convert from kobo to NGN
      
      // First find pending transactions for this virtual account
      const transactions = await prisma.transaction.findMany({
        where: {
          virtualAccountNumber: data.dedicated_account?.account_number,
          status: 'PENDING',
        },
        include: {
          seller: {
            select: {
              id: true,
              fullName: true,
              email: true,
              walletAddress: true,
            },
          },
          vendor: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  walletAddress: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'asc', // Process oldest orders first
        },
      });

      if (!transactions || transactions.length === 0) {
        console.log(`No pending transactions found for account: ${data.dedicated_account?.account_number}`);
        return;
      }

      // Find exact amount match first
      let transaction = transactions.find(t => 
        Math.abs(t.amountNgn - paidAmountNgn) < 0.01 // Allow 1 kobo tolerance for rounding
      );

      if (!transaction) {
        // Cancel the most recent order due to payment mismatch
        const orderToCancel = transactions[0]; // Most recent order
        
        await prisma.transaction.update({
          where: { id: orderToCancel.id },
          data: {
            status: 'CANCELLED',
          },
        });

        // Log payment mismatch for investigation
        const accountNumber = data.dedicated_account?.account_number || 'Unknown Account';
        console.error(`Payment amount mismatch for account ${accountNumber}:`);
        console.error(`Paid: ₦${paidAmountNgn.toLocaleString()}`);
        console.error(`Expected amounts: ${transactions.map(t => `₦${t.amountNgn.toLocaleString()}`).join(', ')}`);
        console.error(`Order ${orderToCancel.id} has been cancelled`);
        
        // Process automatic refund
        try {
          if (orderToCancel.sellerId) {
            const userBankAccountId = await RefundService.getUserBankAccountForRefund(orderToCancel.sellerId);
            if (userBankAccountId) {
              await RefundService.refundPaymentMismatch(
                orderToCancel.id,
                paidAmountNgn,
                userBankAccountId
              );
              console.log(`Refund initiated for payment mismatch: ₦${paidAmountNgn.toLocaleString()}`);
            } else {
              console.error(`No bank account found for refund - Order: ${orderToCancel.id}`);
            }
          } else {
            console.error(`No seller ID found for refund - Order: ${orderToCancel.id}`);
          }
        } catch (refundError) {
          console.error('Failed to process refund for payment mismatch:', refundError);
        }
        
        // Send alert and cancellation emails
        await this.handlePaymentMismatch(data, transactions, paidAmountNgn);
        
        // Notify seller about order cancellation
        await this.notifySellerOrderCancelled(orderToCancel, paidAmountNgn);
        return;
      }

      // Validate payment hasn't already been processed
      const existingPayment = await prisma.payment.findFirst({
        where: {
          paystackReference: data.reference,
        },
      });

      if (existingPayment) {
        console.log(`Payment ${data.reference} already processed`);
        return;
      }

      // Update transaction status to payment confirmed
      const updatedTransaction = await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          status: 'PAYMENT_CONFIRMED',
          paymentReference: data.reference,
        },
        include: {
          vendor: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  walletAddress: true,
                },
              },
            },
          },
          seller: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
      });

      // Create payment record
      // Parse transaction date with fallback to current date
      let paidAt = new Date();
      if (data.transaction_date) {
        const parsedDate = new Date(data.transaction_date);
        if (!isNaN(parsedDate.getTime())) {
          paidAt = parsedDate;
        }
      }

      await prisma.payment.create({
        data: {
          transactionId: transaction.id,
          paystackReference: data.reference,
          amount: paidAmountNgn,
          currency: data.currency,
          status: 'PAID',
          paidAt: paidAt,
        },
      });

      // Notify seller to send STRK USDT
      await this.notifySellerToSendToken(updatedTransaction);

      console.log(`Payment confirmed for transaction: ${transaction.id} - Amount: ₦${paidAmountNgn.toLocaleString()}`);
    } catch (error) {
      console.error('Error handling charge success:', error);
      throw error;
    }
  }

  // Handle payment amount mismatches
  private static async handlePaymentMismatch(
    paymentData: any, 
    pendingTransactions: any[], 
    paidAmount: number
  ): Promise<void> {
    try {
      // Log the mismatch to database for investigation
      // Note: We can't create a Payment record without a transaction, 
      // so we'll log this differently for now
      console.error(`=== PAYMENT AMOUNT MISMATCH ===`);
      console.error(`Reference: ${paymentData.reference}`);
      console.error(`Account: ${paymentData.dedicated_account?.account_number}`);
      console.error(`Paid Amount: ₦${paidAmount.toLocaleString()}`);
      console.error(`Expected Amounts: ${pendingTransactions.map(t => `₦${t.amountNgn.toLocaleString()}`).join(', ')}`);
      console.error(`Customer: ${paymentData.customer?.email}`);
      console.error(`==============================`);

      // Get vendor email for notification
      const vendorUser = await prisma.user.findFirst({
        where: {
          vendor: {
            paystackAccountNumber: paymentData.dedicated_account?.account_number,
          },
        },
        select: {
          email: true,
          fullName: true,
        },
      });

      if (vendorUser) {
        // Send email notification about amount mismatch
        const subject = `Payment Amount Mismatch - ${paymentData.reference}`;
        const expectedAmounts = pendingTransactions.map(t => `₦${t.amountNgn.toLocaleString()}`).join(', ');
        
        const text = `
Payment Amount Mismatch Detected

Payment Details:
- Reference: ${paymentData.reference}
- Amount Received: ₦${paidAmount.toLocaleString()}
- Account: ${paymentData.dedicated_account?.account_number}

Expected Amounts:
${expectedAmounts}

Please check your Paystack dashboard and contact support if needed.
        `;

        await EmailService.sendEmail(vendorUser.email, subject, text);
      }

      console.error(`Payment mismatch handled for reference: ${paymentData.reference}`);
    } catch (error) {
      console.error('Error handling payment mismatch:', error);
    }
  }

  // Handle transfer success (when we transfer money to seller's account or process refunds)
  private static async handleTransferSuccess(event: PaystackWebhookEvent): Promise<void> {
    try {
      const { data } = event;
      
      // Check if this is a refund transfer (references start with "refund_")
      if (data.reference.startsWith('refund_')) {
        await RefundService.handleRefundWebhook({
          reference: data.reference,
          status: 'success',
          amount: data.amount,
        });
        return;
      }
      
      // Update transaction status to completed for regular transfers
      const transaction = await prisma.transaction.findFirst({
        where: {
          paymentReference: data.reference,
          status: 'STRK_CONFIRMED',
        },
      });

      if (transaction) {
        await prisma.transaction.update({
          where: { id: transaction.id },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
          },
        });

        console.log(`Transaction completed: ${transaction.id}`);
      }
    } catch (error) {
      console.error('Error handling transfer success:', error);
      throw error;
    }
  }

  // Handle transfer failure (refund scenario or regular transfers)
  private static async handleTransferFailed(event: PaystackWebhookEvent): Promise<void> {
    try {
      const { data } = event;
      
      // Check if this is a refund transfer failure
      if (data.reference.startsWith('refund_')) {
        await RefundService.handleRefundWebhook({
          reference: data.reference,
          status: 'failed',
          amount: data.amount,
        });
        
        // Send alert to admin about failed refund
        console.error(`URGENT: Refund failed for reference: ${data.reference}`);
        console.error('Manual intervention required for refund processing');
        return;
      }
      
      console.error(`Transfer failed: ${data.reference}`, data);
      
      // Could implement retry logic or manual intervention notification here
    } catch (error) {
      console.error('Error handling transfer failed:', error);
      throw error;
    }
  }

  // Handle dedicated account assignment
  private static async handleDedicatedAccountAssignment(event: PaystackWebhookEvent): Promise<void> {
    try {
      console.log('Dedicated account assigned:', event.data.dedicated_account);
    } catch (error) {
      console.error('Error handling dedicated account assignment:', error);
      throw error;
    }
  }

  // Handle dedicated account assignment failure
  private static async handleDedicatedAccountAssignmentFailed(event: PaystackWebhookEvent): Promise<void> {
    try {
      console.error('Dedicated account assignment failed:', event.data);
    } catch (error) {
      console.error('Error handling dedicated account assignment failure:', error);
      throw error;
    }
  }

  // Notify seller to send STRK USDT tokens
  private static async notifySellerToSendToken(transaction: any): Promise<void> {
    try {
      const subject = `Send STRK USDT - Order #${transaction.id}`;
      const text = `
Payment Confirmed! Please send your STRK USDT tokens.

Order Details:
- Order ID: ${transaction.id}
- Amount to send: ${transaction.amountStrk} STRK USDT
- Vendor wallet: ${transaction.vendor.user.walletAddress}

IMPORTANT: Send exactly ${transaction.amountStrk} STRK USDT to: ${transaction.vendor.user.walletAddress}

Instructions:
1. Send exactly ${transaction.amountStrk} STRK USDT to: ${transaction.vendor.user.walletAddress}
2. After sending, submit the transaction hash in your order dashboard
3. We'll verify the transaction and release your payment

Important: You must send the tokens within 15 minutes or the order will be cancelled.
      `;

      await EmailService.sendEmail(
        transaction.seller.email,
        subject,
        text
      );

      console.log(`Seller notification sent for transaction: ${transaction.id}`);
    } catch (error) {
      console.error('Failed to send seller notification email:', error);
    }
  }

  // Notify seller when order is cancelled due to payment mismatch
  private static async notifySellerOrderCancelled(transaction: any, paidAmount: number): Promise<void> {
    try {
      const subject = `Order Cancelled - Payment Amount Mismatch`;
      const text = `
Your order has been cancelled due to a payment amount mismatch.

Order Details:
- Order ID: ${transaction.id}
- Expected Amount: ₦${transaction.amountNgn.toLocaleString()}
- Amount Received: ₦${paidAmount.toLocaleString()}
- STRK Amount: ${transaction.amountStrk} USDT

The buyer sent an incorrect amount. You can create a new order from the listings page.

If you believe this is an error, please contact support.
      `;

      await EmailService.sendEmail(
        transaction.seller.email,
        subject,
        text
      );

      console.log(`Cancellation notification sent to seller: ${transaction.seller.email}`);
    } catch (error) {
      console.error('Failed to send cancellation notification:', error);
    }
  }

  // Cancel expired orders (to be called by a cron job)
  static async processExpiredOrders(): Promise<void> {
    try {
      const expiredCount = await OrderService.cancelExpiredOrders();
      console.log(`Processed ${expiredCount} expired orders`);
    } catch (error) {
      console.error('Error processing expired orders:', error);
    }
  }
} 