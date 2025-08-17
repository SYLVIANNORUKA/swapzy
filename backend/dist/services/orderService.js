"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderService = void 0;
const client_1 = require("@prisma/client");
const refundService_1 = require("./refundService");
const emailService_1 = __importDefault(require("./emailService"));
const starknetService_1 = require("./starknetService");
const prisma = new client_1.PrismaClient();
class OrderService {
    static async createOrder(userId, orderData) {
        try {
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
            if (!user.userAccounts || user.userAccounts.length === 0) {
                throw new Error('You must add a bank account before placing orders. Please add your bank account details first.');
            }
            const selectedBankAccount = user.userAccounts.find(account => account.id === orderData.userBankAccountId && account.isActive);
            if (!selectedBankAccount) {
                throw new Error('Invalid bank account selected. Please choose one of your active bank accounts.');
            }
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
            if (listing.vendor.userId === userId) {
                throw new Error('You cannot place orders on your own listings');
            }
            if (!listing.vendor.user.walletAddress) {
                throw new Error('Vendor wallet address not set');
            }
            const amountNgn = orderData.amountStrk * listing.rate;
            if (amountNgn < listing.minAmount) {
                throw new Error(`Minimum amount is ₦${listing.minAmount.toLocaleString()}`);
            }
            if (amountNgn > listing.maxAmount) {
                throw new Error(`Maximum amount is ₦${listing.maxAmount.toLocaleString()}`);
            }
            const expiryTime = new Date();
            expiryTime.setMinutes(expiryTime.getMinutes() + 15);
            const transaction = await prisma.transaction.create({
                data: {
                    type: 'SELL',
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
        }
        catch (error) {
            throw error;
        }
    }
    static async getOrderById(orderId, userId) {
        try {
            const where = { id: orderId };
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
        }
        catch (error) {
            throw error;
        }
    }
    static async getUserOrders(userId) {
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
        }
        catch (error) {
            throw error;
        }
    }
    static async getVendorOrders(vendorId) {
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
        }
        catch (error) {
            throw error;
        }
    }
    static async updateOrderStatus(orderId, status, userId) {
        try {
            const order = await this.getOrderById(orderId, userId);
            const updatedOrder = await prisma.transaction.update({
                where: { id: orderId },
                data: { status: status },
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
        }
        catch (error) {
            throw error;
        }
    }
    static async submitStrkTransactionHash(orderId, transactionHash, userId) {
        try {
            const order = await this.getOrderById(orderId, userId);
            if (order.status === 'COMPLETED') {
                throw new Error('This order has already been completed successfully. No further action is required.');
            }
            if (order.status !== 'PAYMENT_CONFIRMED' && order.status !== 'STRK_PENDING') {
                throw new Error(`Cannot submit transaction hash for order with status: ${order.status}. Order must be in payment confirmed or pending verification state.`);
            }
            if (order.sellerId !== userId) {
                throw new Error('Only the seller can submit transaction hash');
            }
            if (!order.seller?.walletAddress || !order.vendor?.user?.walletAddress) {
                throw new Error('Missing wallet addresses for verification');
            }
            const verification = await starknetService_1.StarknetService.verifyTransaction(transactionHash, order.seller.walletAddress, order.vendor.user.walletAddress, order.amountStrk);
            if (!verification.isValid) {
                throw new Error(`Transaction verification failed: ${verification.error || 'Invalid transaction'}`);
            }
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
            try {
                await starknetService_1.StarknetService.processVerifiedTransfer(orderId, transactionHash);
                await this.notifyTransactionVerified(updatedOrder, true);
                const finalOrder = await this.getOrderById(orderId, userId);
                return finalOrder;
            }
            catch (transferError) {
                console.error('Transfer failed, reverting order status:', transferError);
                await prisma.transaction.update({
                    where: { id: orderId },
                    data: {
                        status: 'PAYMENT_CONFIRMED',
                        strkTransactionHash: null,
                    },
                });
                await this.notifyTransactionVerified(updatedOrder, false);
                throw new Error(`Transaction verified but transfer failed: ${transferError.message || 'Unknown error'}`);
            }
        }
        catch (error) {
            throw error;
        }
    }
    static async verifyStrkTransaction(orderId, transactionHash) {
        try {
            const order = await this.getOrderById(orderId);
            if (!order.seller?.walletAddress || !order.vendor?.user?.walletAddress) {
                throw new Error('Missing wallet addresses for verification');
            }
            const verification = await starknetService_1.StarknetService.verifyTransaction(transactionHash, order.seller.walletAddress, order.vendor.user.walletAddress, order.amountStrk);
            if (verification.isValid) {
                await starknetService_1.StarknetService.processVerifiedTransfer(orderId, transactionHash);
                await this.notifyTransactionVerified(order, true);
            }
            else {
                console.error(`Transaction verification failed for order ${orderId}:`, verification.error);
                setTimeout(async () => {
                    await this.handleVerificationTimeout(orderId);
                }, 15 * 60 * 1000);
            }
        }
        catch (error) {
            console.error(`Error verifying STRK transaction for order ${orderId}:`, error);
            setTimeout(async () => {
                await this.handleVerificationTimeout(orderId);
            }, 15 * 60 * 1000);
        }
    }
    static async handleVerificationTimeout(orderId) {
        try {
            const order = await this.getOrderById(orderId);
            if (order.status !== 'STRK_PENDING') {
                return;
            }
            if (order.strkTransactionHash) {
                const verification = await starknetService_1.StarknetService.verifyTransaction(order.strkTransactionHash, order.seller?.walletAddress || '', order.vendor?.user?.walletAddress || '', order.amountStrk);
                if (verification.isValid) {
                    await starknetService_1.StarknetService.processVerifiedTransfer(orderId, order.strkTransactionHash);
                    await this.notifyTransactionVerified(order, true);
                    return;
                }
            }
            await prisma.transaction.update({
                where: { id: orderId },
                data: { status: 'CANCELLED' },
            });
            console.log(`Order ${orderId} cancelled due to verification timeout. Vendor refund needed.`);
            await this.notifyTransactionVerified(order, false);
        }
        catch (error) {
            console.error(`Error handling verification timeout for order ${orderId}:`, error);
        }
    }
    static async notifyTransactionVerified(order, success) {
        try {
            if (success) {
                const sellerSubject = `Order Completed - ₦${order.amountNgn.toLocaleString()}`;
                const sellerText = `
Your STRK USDT sale has been completed successfully!

Order Details:
- Order ID: ${order.id}
- Amount: ${order.amountStrk} STRK USDT
- Payment: ₦${order.amountNgn.toLocaleString()}

Your payment has been transferred to your bank account.
        `;
                await emailService_1.default.sendEmail(order.seller.email, sellerSubject, sellerText);
                const vendorSubject = `Order Completed - ${order.amountStrk} STRK USDT Received`;
                const vendorText = `
You have successfully received STRK USDT!

Order Details:
- Order ID: ${order.id}
- Amount Received: ${order.amountStrk} STRK USDT
- From: ${order.seller.fullName}

The payment has been transferred to the seller.
        `;
                await emailService_1.default.sendEmail(order.vendor.user.email, vendorSubject, vendorText);
            }
            else {
                const subject = `Order Cancelled - ${order.id}`;
                const text = `
Your order has been cancelled due to token transfer verification failure.

Order ID: ${order.id}
Amount: ${order.amountStrk} STRK USDT

If you sent the tokens but verification failed, please contact support.
        `;
                await emailService_1.default.sendEmail(order.seller.email, subject, text);
                await emailService_1.default.sendEmail(order.vendor.user.email, subject, text);
            }
        }
        catch (error) {
            console.error('Failed to send verification notification emails:', error);
        }
    }
    static async cancelExpiredOrders() {
        try {
            const now = new Date();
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
                                gt: 0,
                            },
                        },
                    },
                    seller: true,
                },
            });
            let refundCount = 0;
            for (const order of expiredOrdersToRefund) {
                if (order.payments.length > 0 && order.sellerId) {
                    try {
                        const userBankAccountId = await refundService_1.RefundService.getUserBankAccountForRefund(order.sellerId);
                        if (userBankAccountId) {
                            await refundService_1.RefundService.refundExpiredOrder(order.id, userBankAccountId);
                            refundCount++;
                            console.log(`Refund initiated for expired order: ${order.id}`);
                        }
                        else {
                            console.error(`No bank account found for refund - Expired Order: ${order.id}`);
                        }
                    }
                    catch (refundError) {
                        console.error(`Failed to process refund for expired order ${order.id}:`, refundError);
                    }
                }
            }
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
        }
        catch (error) {
            console.error('Error cancelling expired orders:', error);
            throw error;
        }
    }
    static async notifyVendorOfNewOrder(transaction) {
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
            await emailService_1.default.sendEmail(transaction.vendor.user.email, subject, text);
        }
        catch (error) {
            console.error('Failed to send vendor notification email:', error);
        }
    }
}
exports.OrderService = OrderService;
//# sourceMappingURL=orderService.js.map