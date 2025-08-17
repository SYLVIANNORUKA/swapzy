"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionService = void 0;
const client_1 = require("@prisma/client");
const paystackService_1 = require("./paystackService");
const vendorService_1 = require("./vendorService");
const prisma = new client_1.PrismaClient();
class TransactionService {
    static async createTransaction(data) {
        try {
            const vendor = await vendorService_1.VendorService.getVendorById(data.vendorId);
            if (!vendor) {
                throw new Error('Vendor not found');
            }
            if (data.amountStrk < vendor.minAmount || data.amountStrk > vendor.maxAmount) {
                throw new Error(`Amount must be between ${vendor.minAmount} and ${vendor.maxAmount} STRK`);
            }
            const amountNgn = data.amountStrk / vendor.strkRatePerNaira;
            const transaction = await prisma.transaction.create({
                data: {
                    type: data.type,
                    amountStrk: data.amountStrk,
                    amountNgn: amountNgn,
                    rate: vendor.strkRatePerNaira,
                    vendorId: data.vendorId,
                    buyerId: data.type === 'BUY' ? data.userId : undefined,
                    sellerId: data.type === 'SELL' ? data.userId : undefined,
                    status: 'PENDING',
                    paymentExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
                },
                include: {
                    vendor: {
                        include: {
                            user: true,
                        },
                    },
                    buyer: true,
                    seller: true,
                },
            });
            return transaction;
        }
        catch (error) {
            console.error('Error creating transaction:', error);
            throw error;
        }
    }
    static async getTransactionById(transactionId) {
        try {
            const transaction = await prisma.transaction.findUnique({
                where: { id: transactionId },
                include: {
                    vendor: {
                        include: {
                            user: true,
                        },
                    },
                    buyer: true,
                    seller: true,
                    payments: true,
                },
            });
            if (!transaction) {
                throw new Error('Transaction not found');
            }
            return transaction;
        }
        catch (error) {
            throw error;
        }
    }
    static async getUserTransactions(userId, filters) {
        try {
            const where = {
                OR: [
                    { buyerId: userId },
                    { sellerId: userId },
                ],
            };
            if (filters?.type) {
                where.type = filters.type;
            }
            if (filters?.status) {
                where.status = filters.status;
            }
            const page = filters?.page || 1;
            const limit = filters?.limit || 10;
            const offset = (page - 1) * limit;
            const [transactions, total] = await Promise.all([
                prisma.transaction.findMany({
                    where,
                    include: {
                        vendor: {
                            include: {
                                user: true,
                            },
                        },
                        buyer: true,
                        seller: true,
                    },
                    orderBy: {
                        createdAt: 'desc',
                    },
                    skip: offset,
                    take: limit,
                }),
                prisma.transaction.count({ where }),
            ]);
            return {
                transactions,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            };
        }
        catch (error) {
            throw error;
        }
    }
    static async getVendorTransactions(vendorId, filters) {
        try {
            const where = {
                vendorId,
            };
            if (filters?.type) {
                where.type = filters.type;
            }
            if (filters?.status) {
                where.status = filters.status;
            }
            const page = filters?.page || 1;
            const limit = filters?.limit || 10;
            const offset = (page - 1) * limit;
            const [transactions, total] = await Promise.all([
                prisma.transaction.findMany({
                    where,
                    include: {
                        vendor: {
                            include: {
                                user: true,
                            },
                        },
                        buyer: true,
                        seller: true,
                    },
                    orderBy: {
                        createdAt: 'desc',
                    },
                    skip: offset,
                    take: limit,
                }),
                prisma.transaction.count({ where }),
            ]);
            return {
                transactions,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            };
        }
        catch (error) {
            throw error;
        }
    }
    static async updateTransaction(transactionId, data) {
        try {
            const transaction = await prisma.transaction.update({
                where: { id: transactionId },
                data,
                include: {
                    vendor: {
                        include: {
                            user: true,
                        },
                    },
                    buyer: true,
                    seller: true,
                },
            });
            return transaction;
        }
        catch (error) {
            throw error;
        }
    }
    static async approveTransaction(transactionId, vendorUserId) {
        try {
            const transaction = await this.getTransactionById(transactionId);
            if (transaction.vendor.userId !== vendorUserId) {
                throw new Error('Unauthorized to approve this transaction');
            }
            if (transaction.status !== 'PENDING') {
                throw new Error('Transaction cannot be approved in current state');
            }
            const updatedTransaction = await this.updateTransaction(transactionId, {
                status: 'APPROVED',
            });
            return updatedTransaction;
        }
        catch (error) {
            throw error;
        }
    }
    static async generateVirtualAccount(transactionId) {
        try {
            const transaction = await this.getTransactionById(transactionId);
            if (transaction.status !== 'APPROVED') {
                throw new Error('Transaction must be approved first');
            }
            const customerEmail = transaction.type === 'BUY'
                ? transaction.buyer?.email
                : transaction.seller?.email;
            if (!customerEmail) {
                throw new Error('Customer email not found');
            }
            const virtualAccount = await paystackService_1.PaystackService.generateVirtualAccount(transactionId, transaction.amountNgn, customerEmail, {
                transaction_id: transactionId,
                transaction_type: transaction.type,
                vendor_id: transaction.vendorId,
            });
            const updatedTransaction = await this.updateTransaction(transactionId, {
                status: 'PAYMENT_PENDING',
                virtualAccountNumber: virtualAccount.account_number,
                paymentExpiresAt: new Date(virtualAccount.expires_at),
            });
            return {
                transaction: updatedTransaction,
                virtualAccount,
            };
        }
        catch (error) {
            throw error;
        }
    }
    static async submitBlockchainHash(transactionId, hash, userId) {
        try {
            const transaction = await this.getTransactionById(transactionId);
            const canSubmit = transaction.type === 'BUY'
                ? transaction.vendor.userId === userId
                : transaction.buyerId === userId;
            if (!canSubmit) {
                throw new Error('Unauthorized to submit blockchain hash');
            }
            if (transaction.status !== 'PAYMENT_CONFIRMED') {
                throw new Error('Payment must be confirmed before submitting blockchain hash');
            }
            const updatedTransaction = await this.updateTransaction(transactionId, {
                status: 'STRK_PENDING',
                strkTransactionHash: hash,
            });
            return updatedTransaction;
        }
        catch (error) {
            throw error;
        }
    }
    static async completeTransaction(transactionId) {
        try {
            const transaction = await this.getTransactionById(transactionId);
            if (transaction.status !== 'STRK_CONFIRMED') {
                throw new Error('Transaction not ready to complete');
            }
            const updatedTransaction = await this.updateTransaction(transactionId, {
                status: 'COMPLETED',
            });
            if (transaction.type === 'SELL') {
                await this.processSellerPayout(transaction);
            }
            else {
                await this.processVendorPayout(transaction);
            }
            return updatedTransaction;
        }
        catch (error) {
            throw error;
        }
    }
    static async cancelTransaction(transactionId, userId, reason) {
        try {
            const transaction = await this.getTransactionById(transactionId);
            const canCancel = transaction.buyerId === userId ||
                transaction.sellerId === userId ||
                transaction.vendor.userId === userId;
            if (!canCancel) {
                throw new Error('Unauthorized to cancel this transaction');
            }
            if (['COMPLETED', 'CANCELLED'].includes(transaction.status)) {
                throw new Error('Transaction cannot be cancelled in current state');
            }
            const updatedTransaction = await this.updateTransaction(transactionId, {
                status: 'CANCELLED',
            });
            return updatedTransaction;
        }
        catch (error) {
            throw error;
        }
    }
    static async checkExpiredTransactions() {
        try {
            const expiredTransactions = await prisma.transaction.findMany({
                where: {
                    paymentExpiresAt: {
                        lt: new Date(),
                    },
                    status: {
                        in: ['PENDING', 'APPROVED', 'PAYMENT_PENDING'],
                    },
                },
            });
            for (const transaction of expiredTransactions) {
                await this.updateTransaction(transaction.id, {
                    status: 'EXPIRED',
                });
            }
            return expiredTransactions.length;
        }
        catch (error) {
            console.error('Error checking expired transactions:', error);
            throw error;
        }
    }
    static async processSellerPayout(transaction) {
        try {
            if (!transaction.seller?.bankAccountNumber || !transaction.seller?.bankCode) {
                throw new Error('Seller bank details not found');
            }
            const reference = `seller_payout_${transaction.id}_${Date.now()}`;
            await paystackService_1.PaystackService.initiateTransfer(transaction.seller.bankAccountNumber, transaction.amountNgn, reference, `Payment for STRK sale - Transaction ${transaction.id}`);
            console.log('Seller payout processed:', reference);
        }
        catch (error) {
            console.error('Error processing seller payout:', error);
            throw error;
        }
    }
    static async processVendorPayout(transaction) {
        try {
            if (!transaction.vendor?.user?.bankAccountNumber || !transaction.vendor?.user?.bankCode) {
                throw new Error('Vendor bank details not found');
            }
            const reference = `vendor_payout_${transaction.id}_${Date.now()}`;
            await paystackService_1.PaystackService.initiateTransfer(transaction.vendor.user.bankAccountNumber, transaction.amountNgn, reference, `Payment for STRK purchase - Transaction ${transaction.id}`);
            console.log('Vendor payout processed:', reference);
        }
        catch (error) {
            console.error('Error processing vendor payout:', error);
            throw error;
        }
    }
}
exports.TransactionService = TransactionService;
//# sourceMappingURL=transactionService.js.map