"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountService = void 0;
const client_1 = require("@prisma/client");
const paystackService_1 = require("./paystackService");
const prisma = new client_1.PrismaClient();
class AccountService {
    static async resolveAccountNumber(accountNumber, bankCode) {
        try {
            const accountDetails = await paystackService_1.PaystackService.resolveAccountNumber(accountNumber, bankCode);
            return accountDetails;
        }
        catch (error) {
            throw error;
        }
    }
    static async createAccount(userId, accountData) {
        try {
            const resolvedAccount = await this.resolveAccountNumber(accountData.accountNumber, accountData.bankCode);
            if (!resolvedAccount || !resolvedAccount.account_name) {
                throw new Error('Invalid account details. Please check account number and bank code.');
            }
            const user = await prisma.user.findUnique({
                where: { id: userId },
                include: {
                    userAccounts: true,
                    vendor: true,
                },
            });
            if (!user) {
                throw new Error('User not found');
            }
            const maxAccounts = user.isVendor ? 2 : 1;
            if (user.userAccounts.length >= maxAccounts) {
                throw new Error(`Maximum ${maxAccounts} account${maxAccounts > 1 ? 's' : ''} allowed for ${user.isVendor ? 'vendors' : 'users'}`);
            }
            const existingAccount = await prisma.userAccount.findFirst({
                where: {
                    userId,
                    accountNumber: accountData.accountNumber,
                    isActive: true,
                },
            });
            if (existingAccount) {
                throw new Error('Account number already exists for this user');
            }
            if (accountData.isDefault) {
                await prisma.userAccount.updateMany({
                    where: { userId, isDefault: true },
                    data: { isDefault: false },
                });
            }
            const isFirstAccount = user.userAccounts.length === 0;
            const banks = await paystackService_1.PaystackService.listBanks();
            const bank = banks.find(b => b.code === accountData.bankCode);
            const bankName = bank ? bank.name : 'Unknown Bank';
            const account = await prisma.userAccount.create({
                data: {
                    userId,
                    accountName: resolvedAccount.account_name,
                    accountNumber: accountData.accountNumber,
                    bankName: bankName,
                    bankCode: accountData.bankCode,
                    accountType: accountData.accountType,
                    isDefault: accountData.isDefault || isFirstAccount,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            fullName: true,
                            isVendor: true,
                        },
                    },
                },
            });
            return account;
        }
        catch (error) {
            throw error;
        }
    }
    static async getUserAccounts(userId) {
        try {
            const accounts = await prisma.userAccount.findMany({
                where: {
                    userId,
                    isActive: true,
                },
                orderBy: [
                    { isDefault: 'desc' },
                    { createdAt: 'desc' },
                ],
            });
            return accounts;
        }
        catch (error) {
            throw error;
        }
    }
    static async updateAccount(accountId, userId, updateData) {
        try {
            const existingAccount = await prisma.userAccount.findUnique({
                where: { id: accountId },
            });
            if (!existingAccount) {
                throw new Error('Account not found');
            }
            if (existingAccount.userId !== userId) {
                throw new Error('Unauthorized to update this account');
            }
            if (updateData.accountNumber && updateData.bankCode) {
                const resolvedAccount = await this.resolveAccountNumber(updateData.accountNumber, updateData.bankCode);
                if (!resolvedAccount || !resolvedAccount.account_name) {
                    throw new Error('Invalid account details. Please check account number and bank code.');
                }
                updateData.accountName = resolvedAccount.account_name;
                const banks = await paystackService_1.PaystackService.listBanks();
                const bank = banks.find(b => b.code === updateData.bankCode);
                if (bank) {
                    updateData.bankName = bank.name;
                }
            }
            if (updateData.isDefault) {
                await prisma.userAccount.updateMany({
                    where: { userId, isDefault: true, id: { not: accountId } },
                    data: { isDefault: false },
                });
            }
            const updatedAccount = await prisma.userAccount.update({
                where: { id: accountId },
                data: updateData,
            });
            return updatedAccount;
        }
        catch (error) {
            throw error;
        }
    }
    static async deleteAccount(accountId, userId) {
        try {
            const existingAccount = await prisma.userAccount.findUnique({
                where: { id: accountId },
            });
            if (!existingAccount) {
                throw new Error('Account not found');
            }
            if (existingAccount.userId !== userId) {
                throw new Error('Unauthorized to delete this account');
            }
            await prisma.userAccount.update({
                where: { id: accountId },
                data: { isActive: false },
            });
            if (existingAccount.isDefault) {
                const nextAccount = await prisma.userAccount.findFirst({
                    where: {
                        userId,
                        isActive: true,
                        id: { not: accountId },
                    },
                    orderBy: { createdAt: 'desc' },
                });
                if (nextAccount) {
                    await prisma.userAccount.update({
                        where: { id: nextAccount.id },
                        data: { isDefault: true },
                    });
                }
            }
            return { message: 'Account deleted successfully' };
        }
        catch (error) {
            throw error;
        }
    }
    static async getBanks() {
        try {
            const banks = await paystackService_1.PaystackService.listBanks();
            return banks.map(bank => ({
                code: bank.code,
                name: bank.name,
                slug: bank.slug,
            }));
        }
        catch (error) {
            throw error;
        }
    }
    static async setDefaultAccount(accountId, userId) {
        try {
            const account = await prisma.userAccount.findUnique({
                where: { id: accountId },
            });
            if (!account) {
                throw new Error('Account not found');
            }
            if (account.userId !== userId) {
                throw new Error('Unauthorized to modify this account');
            }
            if (!account.isActive) {
                throw new Error('Cannot set inactive account as default');
            }
            await prisma.userAccount.updateMany({
                where: { userId, isDefault: true },
                data: { isDefault: false },
            });
            const updatedAccount = await prisma.userAccount.update({
                where: { id: accountId },
                data: { isDefault: true },
            });
            return updatedAccount;
        }
        catch (error) {
            throw error;
        }
    }
}
exports.AccountService = AccountService;
//# sourceMappingURL=accountService.js.map