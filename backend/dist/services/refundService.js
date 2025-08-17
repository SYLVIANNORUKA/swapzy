"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RefundService = void 0;
const client_1 = require("@prisma/client");
const paystackService_1 = require("./paystackService");
const emailService_1 = __importDefault(require("./emailService"));
const prisma = new client_1.PrismaClient();
class RefundService {
    static async processRefund(refundData) {
        try {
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
            const recipientCode = await paystackService_1.PaystackService.createTransferRecipient(userBankAccount.accountNumber, userBankAccount.bankCode, userBankAccount.accountName);
            const refundReference = `refund_${transaction.id}_${Date.now()}`;
            const transferResult = await paystackService_1.PaystackService.initiateTransfer(recipientCode, refundData.amountToRefund, refundReference, `Refund for cancelled order: ${refundData.reason}`);
            const refund = await prisma.payment.create({
                data: {
                    transactionId: transaction.id,
                    paystackReference: refundReference,
                    amount: -refundData.amountToRefund,
                    currency: 'NGN',
                    status: 'PENDING',
                },
            });
            await prisma.transaction.update({
                where: { id: transaction.id },
                data: {
                    paymentReference: refundReference,
                },
            });
            await this.notifyUserOfRefund(transaction, refundData, transferResult);
            console.log(`Refund initiated for transaction ${transaction.id}: ₦${refundData.amountToRefund.toLocaleString()}`);
            return {
                refund,
                transferResult,
                refundReference,
            };
        }
        catch (error) {
            console.error('Error processing refund:', error);
            throw error;
        }
    }
    static async refundPaymentMismatch(transactionId, paidAmount, userBankAccountId) {
        return this.processRefund({
            transactionId,
            reason: 'PAYMENT_MISMATCH',
            amountToRefund: paidAmount,
            userBankAccountId,
        });
    }
    static async refundExpiredOrder(transactionId, userBankAccountId) {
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
    static async getUserBankAccountForRefund(userId) {
        try {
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
        }
        catch (error) {
            console.error('Error getting user bank account for refund:', error);
            return null;
        }
    }
    static async notifyUserOfRefund(transaction, refundData, transferResult) {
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
            await emailService_1.default.sendEmail(transaction.seller.email, subject, text);
            console.log(`Refund notification sent to: ${transaction.seller.email}`);
        }
        catch (error) {
            console.error('Failed to send refund notification:', error);
        }
    }
    static async handleRefundWebhook(webhookData) {
        try {
            const { reference, status, amount } = webhookData;
            const payment = await prisma.payment.findUnique({
                where: { paystackReference: reference },
            });
            if (!payment) {
                console.log(`No refund payment found for reference: ${reference}`);
                return;
            }
            const newStatus = status === 'success' ? 'PAID' : 'FAILED';
            await prisma.payment.update({
                where: { id: payment.id },
                data: {
                    status: newStatus,
                    paidAt: newStatus === 'PAID' ? new Date() : null,
                },
            });
            console.log(`Refund ${newStatus.toLowerCase()} for reference: ${reference}`);
        }
        catch (error) {
            console.error('Error handling refund webhook:', error);
        }
    }
}
exports.RefundService = RefundService;
//# sourceMappingURL=refundService.js.map