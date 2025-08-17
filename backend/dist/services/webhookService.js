"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const client_1 = require("@prisma/client");
const orderService_1 = require("./orderService");
const refundService_1 = require("./refundService");
const emailService_1 = __importDefault(require("./emailService"));
const prisma = new client_1.PrismaClient();
class WebhookService {
    static verifyWebhookSignature(payload, signature) {
        try {
            const secret = process.env.PAYSTACK_SECRET_KEY;
            if (!secret) {
                console.error('PAYSTACK_SECRET_KEY not set');
                return false;
            }
            const hash = crypto_1.default
                .createHmac('sha512', secret)
                .update(payload, 'utf8')
                .digest('hex');
            return hash === signature;
        }
        catch (error) {
            console.error('Error verifying webhook signature:', error);
            return false;
        }
    }
    static async processWebhookEvent(event) {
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
        }
        catch (error) {
            console.error('Error processing webhook event:', error);
            throw error;
        }
    }
    static async handleChargeSuccess(event) {
        try {
            const { data } = event;
            const paidAmountNgn = data.amount / 100;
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
                    createdAt: 'asc',
                },
            });
            if (!transactions || transactions.length === 0) {
                console.log(`No pending transactions found for account: ${data.dedicated_account?.account_number}`);
                return;
            }
            let transaction = transactions.find(t => Math.abs(t.amountNgn - paidAmountNgn) < 0.01);
            if (!transaction) {
                const orderToCancel = transactions[0];
                await prisma.transaction.update({
                    where: { id: orderToCancel.id },
                    data: {
                        status: 'CANCELLED',
                    },
                });
                const accountNumber = data.dedicated_account?.account_number || 'Unknown Account';
                console.error(`Payment amount mismatch for account ${accountNumber}:`);
                console.error(`Paid: ₦${paidAmountNgn.toLocaleString()}`);
                console.error(`Expected amounts: ${transactions.map(t => `₦${t.amountNgn.toLocaleString()}`).join(', ')}`);
                console.error(`Order ${orderToCancel.id} has been cancelled`);
                try {
                    if (orderToCancel.sellerId) {
                        const userBankAccountId = await refundService_1.RefundService.getUserBankAccountForRefund(orderToCancel.sellerId);
                        if (userBankAccountId) {
                            await refundService_1.RefundService.refundPaymentMismatch(orderToCancel.id, paidAmountNgn, userBankAccountId);
                            console.log(`Refund initiated for payment mismatch: ₦${paidAmountNgn.toLocaleString()}`);
                        }
                        else {
                            console.error(`No bank account found for refund - Order: ${orderToCancel.id}`);
                        }
                    }
                    else {
                        console.error(`No seller ID found for refund - Order: ${orderToCancel.id}`);
                    }
                }
                catch (refundError) {
                    console.error('Failed to process refund for payment mismatch:', refundError);
                }
                await this.handlePaymentMismatch(data, transactions, paidAmountNgn);
                await this.notifySellerOrderCancelled(orderToCancel, paidAmountNgn);
                return;
            }
            const existingPayment = await prisma.payment.findFirst({
                where: {
                    paystackReference: data.reference,
                },
            });
            if (existingPayment) {
                console.log(`Payment ${data.reference} already processed`);
                return;
            }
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
            await this.notifySellerToSendToken(updatedTransaction);
            console.log(`Payment confirmed for transaction: ${transaction.id} - Amount: ₦${paidAmountNgn.toLocaleString()}`);
        }
        catch (error) {
            console.error('Error handling charge success:', error);
            throw error;
        }
    }
    static async handlePaymentMismatch(paymentData, pendingTransactions, paidAmount) {
        try {
            console.error(`=== PAYMENT AMOUNT MISMATCH ===`);
            console.error(`Reference: ${paymentData.reference}`);
            console.error(`Account: ${paymentData.dedicated_account?.account_number}`);
            console.error(`Paid Amount: ₦${paidAmount.toLocaleString()}`);
            console.error(`Expected Amounts: ${pendingTransactions.map(t => `₦${t.amountNgn.toLocaleString()}`).join(', ')}`);
            console.error(`Customer: ${paymentData.customer?.email}`);
            console.error(`==============================`);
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
                await emailService_1.default.sendEmail(vendorUser.email, subject, text);
            }
            console.error(`Payment mismatch handled for reference: ${paymentData.reference}`);
        }
        catch (error) {
            console.error('Error handling payment mismatch:', error);
        }
    }
    static async handleTransferSuccess(event) {
        try {
            const { data } = event;
            if (data.reference.startsWith('refund_')) {
                await refundService_1.RefundService.handleRefundWebhook({
                    reference: data.reference,
                    status: 'success',
                    amount: data.amount,
                });
                return;
            }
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
        }
        catch (error) {
            console.error('Error handling transfer success:', error);
            throw error;
        }
    }
    static async handleTransferFailed(event) {
        try {
            const { data } = event;
            if (data.reference.startsWith('refund_')) {
                await refundService_1.RefundService.handleRefundWebhook({
                    reference: data.reference,
                    status: 'failed',
                    amount: data.amount,
                });
                console.error(`URGENT: Refund failed for reference: ${data.reference}`);
                console.error('Manual intervention required for refund processing');
                return;
            }
            console.error(`Transfer failed: ${data.reference}`, data);
        }
        catch (error) {
            console.error('Error handling transfer failed:', error);
            throw error;
        }
    }
    static async handleDedicatedAccountAssignment(event) {
        try {
            console.log('Dedicated account assigned:', event.data.dedicated_account);
        }
        catch (error) {
            console.error('Error handling dedicated account assignment:', error);
            throw error;
        }
    }
    static async handleDedicatedAccountAssignmentFailed(event) {
        try {
            console.error('Dedicated account assignment failed:', event.data);
        }
        catch (error) {
            console.error('Error handling dedicated account assignment failure:', error);
            throw error;
        }
    }
    static async notifySellerToSendToken(transaction) {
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
            await emailService_1.default.sendEmail(transaction.seller.email, subject, text);
            console.log(`Seller notification sent for transaction: ${transaction.id}`);
        }
        catch (error) {
            console.error('Failed to send seller notification email:', error);
        }
    }
    static async notifySellerOrderCancelled(transaction, paidAmount) {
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
            await emailService_1.default.sendEmail(transaction.seller.email, subject, text);
            console.log(`Cancellation notification sent to seller: ${transaction.seller.email}`);
        }
        catch (error) {
            console.error('Failed to send cancellation notification:', error);
        }
    }
    static async processExpiredOrders() {
        try {
            const expiredCount = await orderService_1.OrderService.cancelExpiredOrders();
            console.log(`Processed ${expiredCount} expired orders`);
        }
        catch (error) {
            console.error('Error processing expired orders:', error);
        }
    }
}
exports.WebhookService = WebhookService;
//# sourceMappingURL=webhookService.js.map