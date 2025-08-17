import { PrismaClient } from '@prisma/client';
import { ExchangeRateService } from './exchangeRateService';
import { RefundService } from './refundService';
import EmailService from './emailService';
import { StarknetService } from './starknetService';

const prisma = new PrismaClient();

export interface CreateOrderData {
  listingId: string;
  amountStrk: number; // Amount of STRK USDT to sell
  userBankAccountId: string; // User's bank account to receive NGN
}

export class OrderService {
  // Create a new order (user selling STRK USDT)
  static async createOrder(userId: string, orderData: CreateOrderData) {
    try {
      // Get user details and validate wallet address
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          userAccounts: {
            where: {
              isActive: true,
            },
          },
        },
      });

      if (!user) {
        throw new Error('User not found');
      }

      if (!user.walletAddress) {
        throw new Error('You must set your wallet address before placing orders');
      }

      // Check if user has any bank accounts at all
      if (!user.userAccounts || user.userAccounts.length === 0) {
        throw new Error('You must add a bank account before placing orders. Please add your bank account details first.');
      }

      // Validate the specific bank account provided
      const selectedBankAccount = user.userAccounts.find(
        account => account.id === orderData.userBankAccountId && account.isActive
      );

      if (!selectedBankAccount) {
        throw new Error('Invalid bank account selected. Please choose one of your active bank accounts.');
      }

      // Get listing details
      const listing = await prisma.listing.findUnique({
        where: { id: orderData.listingId, isActive: true },
        include: {
          vendor: {
            include: {
              user: true,
            },
          },
        },
      });

      if (!listing) {
        throw new Error('Listing not found or inactive');
      }

      // Prevent vendor from placing orders on their own listings
      if (listing.vendor.userId === userId) {
        throw new Error('You cannot place orders on your own listings');
      }

      if (!listing.vendor.user.walletAddress) {
        throw new Error('Vendor wallet address not set');
      }

      // Validate amount is within listing limits
      const amountNgn = orderData.amountStrk * listing.rate;

      if (amountNgn < listing.minAmount) {
        throw new Error(`Minimum amount is ₦${listing.minAmount.toLocaleString()}`);
      }

      if (amountNgn > listing.maxAmount) {
        throw new Error(`Maximum amount is ₦${listing.maxAmount.toLocaleString()}`);
      }

      // Set expiry time (15 minutes from now)
      const expiryTime = new Date();
      expiryTime.setMinutes(expiryTime.getMinutes() + 15);

      // Create transaction/order
      const transaction = await prisma.transaction.create({
        data: {
          type: 'SELL', // User is selling STRK USDT
          amountStrk: orderData.amountStrk,
          amountNgn: amountNgn,
          rate: listing.rate,
          sellerId: userId,
          vendorId: listing.vendorId,
          listingId: listing.id,
          status: 'PENDING',
          paymentExpiresAt: expiryTime,
          virtualAccountNumber: listing.vendor.paystackAccountNumber,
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
          listing: {
            select: {
              id: true,
              rate: true,
              orderType: true,
            },
          },
        },
      });

      // Send email notification to vendor
      await this.notifyVendorOfNewOrder(transaction);

      return {
        transaction,
        selectedBankAccount,
        vendorAccount: {
          accountNumber: listing.vendor.paystackAccountNumber,
          accountName: listing.vendor.paystackAccountName,
          bankName: listing.vendor.paystackBankName,
        },
        expiryTime,
      };
    } catch (error) {
      throw error;
    }
  }

  // Get order by ID
  static async getOrderById(orderId: string, userId?: string) {
    try {
      const where: any = { id: orderId };
      
      // If userId provided, ensure user has access to this order
      if (userId) {
        where.OR = [
          { sellerId: userId },
          { buyerId: userId },
          { vendor: { userId: userId } },
        ];
      }

      const transaction = await prisma.transaction.findUnique({
        where,
        include: {
          seller: {
            select: {
              id: true,
              fullName: true,
              email: true,
              walletAddress: true,
            },
          },
          buyer: {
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
          listing: true,
          payments: true,
        },
      });

      if (!transaction) {
        throw new Error('Order not found');
      }

      return transaction;
    } catch (error) {
      throw error;
    }
  }

  // Get user's orders
  static async getUserOrders(userId: string) {
    try {
      const transactions = await prisma.transaction.findMany({
        where: {
          OR: [
            { sellerId: userId },
            { buyerId: userId },
          ],
        },
        include: {
          vendor: {
            include: {
              user: {
                select: {
                  fullName: true,
                },
              },
            },
          },
          listing: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return transactions;
    } catch (error) {
      throw error;
    }
  }

  // Get vendor's orders
  static async getVendorOrders(vendorId: string) {
    try {
      const transactions = await prisma.transaction.findMany({
        where: {
          vendorId: vendorId,
        },
        include: {
          seller: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          buyer: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          listing: true,
          payments: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return transactions;
    } catch (error) {
      throw error;
    }
  }

  // Update order status
  static async updateOrderStatus(orderId: string, status: string, userId: string) {
    try {
      // Get order and verify user has permission
      const order = await this.getOrderById(orderId, userId);
      
      const updatedOrder = await prisma.transaction.update({
        where: { id: orderId },
        data: { status: status as any },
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
      });

      return updatedOrder;
    } catch (error) {
      throw error;
    }
  }

  // Submit STRK transaction hash
  static async submitStrkTransactionHash(orderId: string, transactionHash: string, userId: string) {
    try {
      // Verify user has permission and order is in correct state
      const order = await this.getOrderById(orderId, userId);
      
      // Check if order is already completed
      if (order.status === 'COMPLETED') {
        throw new Error('This order has already been completed successfully. No further action is required.');
      }

      // Check if order is in a valid state for hash submission
      if (order.status !== 'PAYMENT_CONFIRMED' && order.status !== 'STRK_PENDING') {
        throw new Error(`Cannot submit transaction hash for order with status: ${order.status}. Order must be in payment confirmed or pending verification state.`);
      }

      if (order.sellerId !== userId) {
        throw new Error('Only the seller can submit transaction hash');
      }

      if (!order.seller?.walletAddress || !order.vendor?.user?.walletAddress) {
        throw new Error('Missing wallet addresses for verification');
      }

      // Verify transaction on Starknet synchronously
      const verification = await StarknetService.verifyTransaction(
        transactionHash,
        order.seller.walletAddress,
        order.vendor.user.walletAddress,
        order.amountStrk
      );

      if (!verification.isValid) {
        // Don't update order status - keep it in current state so user can retry
        throw new Error(`Transaction verification failed: ${verification.error || 'Invalid transaction'}`);
      }

      // Update order with transaction hash and set to pending verification state
      const updatedOrder = await prisma.transaction.update({
        where: { id: orderId },
        data: { 
          strkTransactionHash: transactionHash,
          status: 'STRK_PENDING',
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
      });

      // Process successful verification immediately
      try {
        await StarknetService.processVerifiedTransfer(orderId, transactionHash);
        
        // Send success notification
        await this.notifyTransactionVerified(updatedOrder, true);

        // Return the updated order with completed status
        const finalOrder = await this.getOrderById(orderId, userId);
        return finalOrder;
      } catch (transferError: any) {
        // If transfer fails, revert order status back to PAYMENT_CONFIRMED
        console.error('Transfer failed, reverting order status:', transferError);
        
        await prisma.transaction.update({
          where: { id: orderId },
          data: { 
            status: 'PAYMENT_CONFIRMED',
            strkTransactionHash: null, // Clear the hash since transfer failed
          },
        });

        // Send failure notification
        await this.notifyTransactionVerified(updatedOrder, false);

        throw new Error(`Transaction verified but transfer failed: ${transferError.message || 'Unknown error'}`);
      }
    } catch (error) {
      throw error;
    }
  }

  // Verify STRK transaction and process if valid
  static async verifyStrkTransaction(orderId: string, transactionHash: string) {
    try {
      // Get order details
      const order = await this.getOrderById(orderId);
      
      if (!order.seller?.walletAddress || !order.vendor?.user?.walletAddress) {
        throw new Error('Missing wallet addresses for verification');
      }

      // Verify transaction on Starknet
      const verification = await StarknetService.verifyTransaction(
        transactionHash,
        order.seller.walletAddress,
        order.vendor.user.walletAddress,
        order.amountStrk
      );

      if (verification.isValid) {
        // Process successful verification
        await StarknetService.processVerifiedTransfer(orderId, transactionHash);
        
        // Send success notification
        await this.notifyTransactionVerified(order, true);
      } else {
        // Handle verification failure
        console.error(`Transaction verification failed for order ${orderId}:`, verification.error);
        
        // Set a timer to retry verification for 15 minutes
        setTimeout(async () => {
          await this.handleVerificationTimeout(orderId);
        }, 15 * 60 * 1000); // 15 minutes
      }
    } catch (error) {
      console.error(`Error verifying STRK transaction for order ${orderId}:`, error);
      
      // Set timeout for retry
      setTimeout(async () => {
        await this.handleVerificationTimeout(orderId);
      }, 15 * 60 * 1000);
    }
  }

  // Handle verification timeout (refund vendor)
  static async handleVerificationTimeout(orderId: string) {
    try {
      const order = await this.getOrderById(orderId);
      
      // Only handle if still in pending verification state
      if (order.status !== 'STRK_PENDING') {
        return;
      }

      // Retry verification one more time
      if (order.strkTransactionHash) {
        const verification = await StarknetService.verifyTransaction(
          order.strkTransactionHash,
          order.seller?.walletAddress || '',
          order.vendor?.user?.walletAddress || '',
          order.amountStrk
        );

        if (verification.isValid) {
          await StarknetService.processVerifiedTransfer(orderId, order.strkTransactionHash);
          await this.notifyTransactionVerified(order, true);
          return;
        }
      }

      // Mark order as cancelled and initiate refund to vendor
      await prisma.transaction.update({
        where: { id: orderId },
        data: { status: 'CANCELLED' },
      });

      // TODO: Implement vendor refund logic here
      console.log(`Order ${orderId} cancelled due to verification timeout. Vendor refund needed.`);
      
      await this.notifyTransactionVerified(order, false);
    } catch (error) {
      console.error(`Error handling verification timeout for order ${orderId}:`, error);
    }
  }

  // Notify users about transaction verification result
  private static async notifyTransactionVerified(order: any, success: boolean) {
    try {
      if (success) {
        // Notify seller of successful completion
        const sellerSubject = `Order Completed - ₦${order.amountNgn.toLocaleString()}`;
        const sellerText = `
Your STRK USDT sale has been completed successfully!

Order Details:
- Order ID: ${order.id}
- Amount: ${order.amountStrk} STRK USDT
- Payment: ₦${order.amountNgn.toLocaleString()}

Your payment has been transferred to your bank account.
        `;

        await EmailService.sendEmail(order.seller.email, sellerSubject, sellerText);

        // Notify vendor of successful transaction
        const vendorSubject = `Order Completed - ${order.amountStrk} STRK USDT Received`;
        const vendorText = `
You have successfully received STRK USDT!

Order Details:
- Order ID: ${order.id}
- Amount Received: ${order.amountStrk} STRK USDT
- From: ${order.seller.fullName}

The payment has been transferred to the seller.
        `;

        await EmailService.sendEmail(order.vendor.user.email, vendorSubject, vendorText);
      } else {
        // Notify about cancellation
        const subject = `Order Cancelled - ${order.id}`;
        const text = `
Your order has been cancelled due to token transfer verification failure.

Order ID: ${order.id}
Amount: ${order.amountStrk} STRK USDT

If you sent the tokens but verification failed, please contact support.
        `;

        await EmailService.sendEmail(order.seller.email, subject, text);
        await EmailService.sendEmail(order.vendor.user.email, subject, text);
      }
    } catch (error) {
      console.error('Failed to send verification notification emails:', error);
    }
  }

  // Cancel expired orders and process refunds
  static async cancelExpiredOrders() {
    try {
      const now = new Date();
      
      // First, find expired orders to process refunds before updating
      const expiredOrdersToRefund = await prisma.transaction.findMany({
        where: {
          paymentExpiresAt: {
            lt: now,
          },
          status: {
            in: ['PENDING', 'PAYMENT_PENDING'],
          },
        },
        include: {
          payments: {
            where: {
              status: 'PAID',
              amount: {
                gt: 0, // Only positive amounts (actual payments, not refunds)
              },
            },
          },
          seller: true,
        },
      });

      // Process refunds for orders that had payments
      let refundCount = 0;
      for (const order of expiredOrdersToRefund) {
        if (order.payments.length > 0 && order.sellerId) {
          try {
            const userBankAccountId = await RefundService.getUserBankAccountForRefund(order.sellerId);
            if (userBankAccountId) {
              await RefundService.refundExpiredOrder(order.id, userBankAccountId);
              refundCount++;
              console.log(`Refund initiated for expired order: ${order.id}`);
            } else {
              console.error(`No bank account found for refund - Expired Order: ${order.id}`);
            }
          } catch (refundError) {
            console.error(`Failed to process refund for expired order ${order.id}:`, refundError);
          }
        }
      }

      // Now cancel the expired orders
      const expiredOrders = await prisma.transaction.updateMany({
        where: {
          paymentExpiresAt: {
            lt: now,
          },
          status: {
            in: ['PENDING', 'PAYMENT_PENDING'],
          },
        },
        data: {
          status: 'EXPIRED',
        },
      });

      console.log(`Cancelled ${expiredOrders.count} expired orders, initiated ${refundCount} refunds`);
      return expiredOrders.count;
    } catch (error) {
      console.error('Error cancelling expired orders:', error);
      throw error;
    }
  }

  // Private method to notify vendor of new order
  private static async notifyVendorOfNewOrder(transaction: any) {
    try {
      const subject = `New Order - ₦${transaction.amountNgn.toLocaleString()}`;
      const text = `
You have received a new order!

Order Details:
- Order ID: ${transaction.id}
- Amount: ${transaction.amountStrk} STRK USDT
- NGN Equivalent: ₦${transaction.amountNgn.toLocaleString()}
- Rate: ₦${transaction.rate}/USD
- Seller: ${transaction.seller.fullName}

Please send ₦${transaction.amountNgn.toLocaleString()} to your virtual account:
Account Number: ${transaction.virtualAccountNumber}
Bank Name: WEMA BANK

This order expires in 15 minutes.
      `;

      await EmailService.sendEmail(
        transaction.vendor.user.email,
        subject,
        text
      );
    } catch (error) {
      console.error('Failed to send vendor notification email:', error);
      // Don't throw error - order creation should succeed even if email fails
    }
  }
} 