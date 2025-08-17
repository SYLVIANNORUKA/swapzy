import { PrismaClient } from '@prisma/client';
import { PaystackService } from './paystackService';

const prisma = new PrismaClient();

export interface CreateAccountData {
  accountName: string;
  accountNumber: string;
  bankCode: string;
  accountType: 'PERSONAL' | 'BUSINESS';
  isDefault?: boolean;
}

export interface UpdateAccountData {
  accountName?: string;
  accountNumber?: string;
  bankCode?: string;
  accountType?: 'PERSONAL' | 'BUSINESS';
  isDefault?: boolean;
  isActive?: boolean;
}

export class AccountService {
  // Resolve account number using Paystack
  static async resolveAccountNumber(accountNumber: string, bankCode: string) {
    try {
      const accountDetails = await PaystackService.resolveAccountNumber(accountNumber, bankCode);
      return accountDetails;
    } catch (error) {
      throw error;
    }
  }

  // Create a new account for user
  static async createAccount(userId: string, accountData: CreateAccountData) {
    try {
      // First resolve account to validate details
      const resolvedAccount = await this.resolveAccountNumber(
        accountData.accountNumber,
        accountData.bankCode
      );

      if (!resolvedAccount || !resolvedAccount.account_name) {
        throw new Error('Invalid account details. Please check account number and bank code.');
      }

      // Check account limits for user type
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

      // Regular users: max 1 account, Vendors: max 2 accounts
      const maxAccounts = user.isVendor ? 2 : 1;
      if (user.userAccounts.length >= maxAccounts) {
        throw new Error(
          `Maximum ${maxAccounts} account${maxAccounts > 1 ? 's' : ''} allowed for ${
            user.isVendor ? 'vendors' : 'users'
          }`
        );
      }

      // Check if account number already exists for this user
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

      // If this is set as default, remove default from other accounts
      if (accountData.isDefault) {
        await prisma.userAccount.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      // If no accounts exist, set as default
      const isFirstAccount = user.userAccounts.length === 0;

      // Get bank name from Paystack banks list
      const banks = await PaystackService.listBanks();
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
    } catch (error) {
      throw error;
    }
  }

  // Get user accounts
  static async getUserAccounts(userId: string) {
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
    } catch (error) {
      throw error;
    }
  }

  // Update account
  static async updateAccount(accountId: string, userId: string, updateData: UpdateAccountData) {
    try {
      // Check if account belongs to user
      const existingAccount = await prisma.userAccount.findUnique({
        where: { id: accountId },
      });

      if (!existingAccount) {
        throw new Error('Account not found');
      }

      if (existingAccount.userId !== userId) {
        throw new Error('Unauthorized to update this account');
      }

      // If updating account number or bank code, resolve again
      if (updateData.accountNumber && updateData.bankCode) {
        const resolvedAccount = await this.resolveAccountNumber(
          updateData.accountNumber,
          updateData.bankCode
        );

        if (!resolvedAccount || !resolvedAccount.account_name) {
          throw new Error('Invalid account details. Please check account number and bank code.');
        }

        updateData.accountName = resolvedAccount.account_name;

        // Get bank name
        const banks = await PaystackService.listBanks();
        const bank = banks.find(b => b.code === updateData.bankCode);
        if (bank) {
          // Add bankName to updateData
          (updateData as any).bankName = bank.name;
        }
      }

      // If setting as default, remove default from other accounts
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
    } catch (error) {
      throw error;
    }
  }

  // Delete account
  static async deleteAccount(accountId: string, userId: string) {
    try {
      // Check if account belongs to user
      const existingAccount = await prisma.userAccount.findUnique({
        where: { id: accountId },
      });

      if (!existingAccount) {
        throw new Error('Account not found');
      }

      if (existingAccount.userId !== userId) {
        throw new Error('Unauthorized to delete this account');
      }

      // Soft delete by setting isActive to false
      await prisma.userAccount.update({
        where: { id: accountId },
        data: { isActive: false },
      });

      // If this was the default account, set another account as default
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
    } catch (error) {
      throw error;
    }
  }

  // Get available banks
  static async getBanks() {
    try {
      const banks = await PaystackService.listBanks();
      return banks.map(bank => ({
        code: bank.code,
        name: bank.name,
        slug: bank.slug,
      }));
    } catch (error) {
      throw error;
    }
  }

  // Set default account
  static async setDefaultAccount(accountId: string, userId: string) {
    try {
      // Check if account belongs to user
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

      // Remove default from other accounts
      await prisma.userAccount.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });

      // Set this account as default
      const updatedAccount = await prisma.userAccount.update({
        where: { id: accountId },
        data: { isDefault: true },
      });

      return updatedAccount;
    } catch (error) {
      throw error;
    }
  }
} 