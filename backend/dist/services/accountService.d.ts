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
export declare class AccountService {
    static resolveAccountNumber(accountNumber: string, bankCode: string): Promise<any>;
    static createAccount(userId: string, accountData: CreateAccountData): Promise<{
        user: {
            id: string;
            fullName: string;
            isVendor: boolean;
        };
    } & {
        id: string;
        bankCode: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        accountNumber: string;
        accountName: string;
        bankName: string;
        accountType: import(".prisma/client").$Enums.AccountType;
        isDefault: boolean;
    }>;
    static getUserAccounts(userId: string): Promise<{
        id: string;
        bankCode: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        accountNumber: string;
        accountName: string;
        bankName: string;
        accountType: import(".prisma/client").$Enums.AccountType;
        isDefault: boolean;
    }[]>;
    static updateAccount(accountId: string, userId: string, updateData: UpdateAccountData): Promise<{
        id: string;
        bankCode: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        accountNumber: string;
        accountName: string;
        bankName: string;
        accountType: import(".prisma/client").$Enums.AccountType;
        isDefault: boolean;
    }>;
    static deleteAccount(accountId: string, userId: string): Promise<{
        message: string;
    }>;
    static getBanks(): Promise<{
        code: any;
        name: any;
        slug: any;
    }[]>;
    static setDefaultAccount(accountId: string, userId: string): Promise<{
        id: string;
        bankCode: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        accountNumber: string;
        accountName: string;
        bankName: string;
        accountType: import(".prisma/client").$Enums.AccountType;
        isDefault: boolean;
    }>;
}
//# sourceMappingURL=accountService.d.ts.map