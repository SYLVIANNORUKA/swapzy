export declare class VendorService {
    static becomeVendor(userId: string): Promise<{
        user: {
            email: string;
            id: string;
            password: string;
            phone: string | null;
            fullName: string;
            bankAccountName: string | null;
            bankAccountNumber: string | null;
            bankCode: string | null;
            walletAddress: string | null;
            kycStatus: import(".prisma/client").$Enums.KycStatus;
            isActive: boolean;
            emailVerified: boolean;
            isVendor: boolean;
            paystackCustomerId: number | null;
            paystackCustomerCode: string | null;
            otpCode: string | null;
            otpExpiresAt: Date | null;
            otpAttempts: number;
            createdAt: Date;
            updatedAt: Date;
        };
        vendor: {
            user: {
                email: string;
                id: string;
                fullName: string;
                kycStatus: import(".prisma/client").$Enums.KycStatus;
                isActive: boolean;
                isVendor: boolean;
                paystackCustomerId: number | null;
                paystackCustomerCode: string | null;
                createdAt: Date;
                updatedAt: Date;
            };
        } & {
            id: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            businessName: string | null;
            strkRatePerNaira: number | null;
            minAmount: number | null;
            maxAmount: number | null;
            approvalStatus: import(".prisma/client").$Enums.ApprovalStatus;
            reputationScore: number;
            totalTransactions: number;
            paystackAccountNumber: string | null;
            paystackAccountName: string | null;
            paystackBankName: string | null;
            paystackBankId: number | null;
            paystackAccountId: number | null;
        };
        paystackCustomer: any;
        dedicatedAccount: any;
    }>;
    static getAllVendors(): Promise<({
        user: {
            email: string;
            id: string;
            fullName: string;
            kycStatus: import(".prisma/client").$Enums.KycStatus;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        businessName: string | null;
        strkRatePerNaira: number | null;
        minAmount: number | null;
        maxAmount: number | null;
        approvalStatus: import(".prisma/client").$Enums.ApprovalStatus;
        reputationScore: number;
        totalTransactions: number;
        paystackAccountNumber: string | null;
        paystackAccountName: string | null;
        paystackBankName: string | null;
        paystackBankId: number | null;
        paystackAccountId: number | null;
    })[]>;
    static getVendorById(vendorId: string): Promise<{
        user: {
            email: string;
            id: string;
            fullName: string;
            kycStatus: import(".prisma/client").$Enums.KycStatus;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        businessName: string | null;
        strkRatePerNaira: number | null;
        minAmount: number | null;
        maxAmount: number | null;
        approvalStatus: import(".prisma/client").$Enums.ApprovalStatus;
        reputationScore: number;
        totalTransactions: number;
        paystackAccountNumber: string | null;
        paystackAccountName: string | null;
        paystackBankName: string | null;
        paystackBankId: number | null;
        paystackAccountId: number | null;
    }>;
    static updateVendor(vendorId: string, updateData: {
        businessName?: string;
        strkRatePerNaira?: number;
        minAmount?: number;
        maxAmount?: number;
    }): Promise<{
        user: {
            email: string;
            id: string;
            fullName: string;
            kycStatus: import(".prisma/client").$Enums.KycStatus;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        businessName: string | null;
        strkRatePerNaira: number | null;
        minAmount: number | null;
        maxAmount: number | null;
        approvalStatus: import(".prisma/client").$Enums.ApprovalStatus;
        reputationScore: number;
        totalTransactions: number;
        paystackAccountNumber: string | null;
        paystackAccountName: string | null;
        paystackBankName: string | null;
        paystackBankId: number | null;
        paystackAccountId: number | null;
    }>;
    static getVendorByUserId(userId: string): Promise<({
        user: {
            email: string;
            id: string;
            fullName: string;
            kycStatus: import(".prisma/client").$Enums.KycStatus;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        businessName: string | null;
        strkRatePerNaira: number | null;
        minAmount: number | null;
        maxAmount: number | null;
        approvalStatus: import(".prisma/client").$Enums.ApprovalStatus;
        reputationScore: number;
        totalTransactions: number;
        paystackAccountNumber: string | null;
        paystackAccountName: string | null;
        paystackBankName: string | null;
        paystackBankId: number | null;
        paystackAccountId: number | null;
    }) | null>;
    static updateVendorReputation(vendorId: string, rating: number): Promise<{
        user: {
            email: string;
            id: string;
            fullName: string;
            kycStatus: import(".prisma/client").$Enums.KycStatus;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        businessName: string | null;
        strkRatePerNaira: number | null;
        minAmount: number | null;
        maxAmount: number | null;
        approvalStatus: import(".prisma/client").$Enums.ApprovalStatus;
        reputationScore: number;
        totalTransactions: number;
        paystackAccountNumber: string | null;
        paystackAccountName: string | null;
        paystackBankName: string | null;
        paystackBankId: number | null;
        paystackAccountId: number | null;
    }>;
    static searchVendors(query: {
        search?: string;
        minRate?: number;
        maxRate?: number;
        minAmount?: number;
        maxAmount?: number;
        sortBy?: 'reputation' | 'rate' | 'transactions';
        sortOrder?: 'asc' | 'desc';
    }): Promise<({
        user: {
            email: string;
            id: string;
            fullName: string;
            kycStatus: import(".prisma/client").$Enums.KycStatus;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        businessName: string | null;
        strkRatePerNaira: number | null;
        minAmount: number | null;
        maxAmount: number | null;
        approvalStatus: import(".prisma/client").$Enums.ApprovalStatus;
        reputationScore: number;
        totalTransactions: number;
        paystackAccountNumber: string | null;
        paystackAccountName: string | null;
        paystackBankName: string | null;
        paystackBankId: number | null;
        paystackAccountId: number | null;
    })[]>;
}
//# sourceMappingURL=vendorService.d.ts.map