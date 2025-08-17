export interface CreateListingData {
    orderType: 'BUY' | 'SELL';
    rate: number;
    minAmount: number;
    maxAmount: number;
}
export interface UpdateListingData {
    rate?: number;
    minAmount?: number;
    maxAmount?: number;
    isActive?: boolean;
}
export declare class ListingService {
    static createListing(vendorId: string, listingData: CreateListingData): Promise<{
        vendor: {
            user: {
                email: string;
                id: string;
                fullName: string;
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
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        minAmount: number;
        maxAmount: number;
        vendorId: string;
        rate: number;
        orderType: import(".prisma/client").$Enums.OrderType;
    }>;
    static getAllListings(filters?: {
        orderType?: 'BUY' | 'SELL';
        minRate?: number;
        maxRate?: number;
        minAmount?: number;
        maxAmount?: number;
        sortBy?: 'rate' | 'created' | 'reputation';
        sortOrder?: 'asc' | 'desc';
    }): Promise<({
        vendor: {
            user: {
                id: string;
                fullName: string;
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
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        minAmount: number;
        maxAmount: number;
        vendorId: string;
        rate: number;
        orderType: import(".prisma/client").$Enums.OrderType;
    })[]>;
    static getVendorListings(vendorId: string): Promise<({
        vendor: {
            user: {
                id: string;
                fullName: string;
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
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        minAmount: number;
        maxAmount: number;
        vendorId: string;
        rate: number;
        orderType: import(".prisma/client").$Enums.OrderType;
    })[]>;
    static updateListing(listingId: string, vendorId: string, updateData: UpdateListingData): Promise<{
        vendor: {
            user: {
                id: string;
                fullName: string;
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
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        minAmount: number;
        maxAmount: number;
        vendorId: string;
        rate: number;
        orderType: import(".prisma/client").$Enums.OrderType;
    }>;
    static deleteListing(listingId: string, vendorId: string): Promise<{
        message: string;
    }>;
    static getListingById(listingId: string): Promise<{
        vendor: {
            user: {
                id: string;
                fullName: string;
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
    } & {
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        minAmount: number;
        maxAmount: number;
        vendorId: string;
        rate: number;
        orderType: import(".prisma/client").$Enums.OrderType;
    }>;
}
//# sourceMappingURL=listingService.d.ts.map