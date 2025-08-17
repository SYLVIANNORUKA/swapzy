export interface CreateOrderData {
    listingId: string;
    amountStrk: number;
    userBankAccountId: string;
}
export declare class OrderService {
    static createOrder(userId: string, orderData: CreateOrderData): Promise<{
        transaction: {
            vendor: {
                user: {
                    email: string;
                    id: string;
                    fullName: string;
                    walletAddress: string | null;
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
            seller: {
                email: string;
                id: string;
                fullName: string;
                walletAddress: string | null;
            } | null;
            listing: {
                id: string;
                rate: number;
                orderType: import(".prisma/client").$Enums.OrderType;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            vendorId: string;
            amountStrk: number;
            status: import(".prisma/client").$Enums.TransactionStatus;
            type: import(".prisma/client").$Enums.TransactionType;
            amountNgn: number;
            rate: number;
            buyerId: string | null;
            sellerId: string | null;
            listingId: string | null;
            virtualAccountNumber: string | null;
            paymentReference: string | null;
            strkTransactionHash: string | null;
            paymentExpiresAt: Date | null;
            completedAt: Date | null;
        };
        selectedBankAccount: {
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
        };
        vendorAccount: {
            accountNumber: string | null;
            accountName: string | null;
            bankName: string | null;
        };
        expiryTime: Date;
    }>;
    static getOrderById(orderId: string, userId?: string): Promise<{
        vendor: {
            user: {
                email: string;
                id: string;
                fullName: string;
                walletAddress: string | null;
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
        buyer: {
            email: string;
            id: string;
            fullName: string;
            walletAddress: string | null;
        } | null;
        seller: {
            email: string;
            id: string;
            fullName: string;
            walletAddress: string | null;
        } | null;
        listing: {
            id: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            minAmount: number;
            maxAmount: number;
            vendorId: string;
            rate: number;
            orderType: import(".prisma/client").$Enums.OrderType;
        } | null;
        payments: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            transactionId: string;
            paystackReference: string;
            amount: number;
            currency: string;
            status: import(".prisma/client").$Enums.PaymentStatus;
            paidAt: Date | null;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        vendorId: string;
        amountStrk: number;
        status: import(".prisma/client").$Enums.TransactionStatus;
        type: import(".prisma/client").$Enums.TransactionType;
        amountNgn: number;
        rate: number;
        buyerId: string | null;
        sellerId: string | null;
        listingId: string | null;
        virtualAccountNumber: string | null;
        paymentReference: string | null;
        strkTransactionHash: string | null;
        paymentExpiresAt: Date | null;
        completedAt: Date | null;
    }>;
    static getUserOrders(userId: string): Promise<({
        vendor: {
            user: {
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
        listing: {
            id: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            minAmount: number;
            maxAmount: number;
            vendorId: string;
            rate: number;
            orderType: import(".prisma/client").$Enums.OrderType;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        vendorId: string;
        amountStrk: number;
        status: import(".prisma/client").$Enums.TransactionStatus;
        type: import(".prisma/client").$Enums.TransactionType;
        amountNgn: number;
        rate: number;
        buyerId: string | null;
        sellerId: string | null;
        listingId: string | null;
        virtualAccountNumber: string | null;
        paymentReference: string | null;
        strkTransactionHash: string | null;
        paymentExpiresAt: Date | null;
        completedAt: Date | null;
    })[]>;
    static getVendorOrders(vendorId: string): Promise<({
        buyer: {
            email: string;
            id: string;
            fullName: string;
        } | null;
        seller: {
            email: string;
            id: string;
            fullName: string;
        } | null;
        listing: {
            id: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            minAmount: number;
            maxAmount: number;
            vendorId: string;
            rate: number;
            orderType: import(".prisma/client").$Enums.OrderType;
        } | null;
        payments: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            transactionId: string;
            paystackReference: string;
            amount: number;
            currency: string;
            status: import(".prisma/client").$Enums.PaymentStatus;
            paidAt: Date | null;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        vendorId: string;
        amountStrk: number;
        status: import(".prisma/client").$Enums.TransactionStatus;
        type: import(".prisma/client").$Enums.TransactionType;
        amountNgn: number;
        rate: number;
        buyerId: string | null;
        sellerId: string | null;
        listingId: string | null;
        virtualAccountNumber: string | null;
        paymentReference: string | null;
        strkTransactionHash: string | null;
        paymentExpiresAt: Date | null;
        completedAt: Date | null;
    })[]>;
    static updateOrderStatus(orderId: string, status: string, userId: string): Promise<{
        vendor: {
            user: {
                email: string;
                id: string;
                fullName: string;
                walletAddress: string | null;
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
        seller: {
            email: string;
            id: string;
            fullName: string;
            walletAddress: string | null;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        vendorId: string;
        amountStrk: number;
        status: import(".prisma/client").$Enums.TransactionStatus;
        type: import(".prisma/client").$Enums.TransactionType;
        amountNgn: number;
        rate: number;
        buyerId: string | null;
        sellerId: string | null;
        listingId: string | null;
        virtualAccountNumber: string | null;
        paymentReference: string | null;
        strkTransactionHash: string | null;
        paymentExpiresAt: Date | null;
        completedAt: Date | null;
    }>;
    static submitStrkTransactionHash(orderId: string, transactionHash: string, userId: string): Promise<{
        vendor: {
            user: {
                email: string;
                id: string;
                fullName: string;
                walletAddress: string | null;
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
        buyer: {
            email: string;
            id: string;
            fullName: string;
            walletAddress: string | null;
        } | null;
        seller: {
            email: string;
            id: string;
            fullName: string;
            walletAddress: string | null;
        } | null;
        listing: {
            id: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            minAmount: number;
            maxAmount: number;
            vendorId: string;
            rate: number;
            orderType: import(".prisma/client").$Enums.OrderType;
        } | null;
        payments: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            transactionId: string;
            paystackReference: string;
            amount: number;
            currency: string;
            status: import(".prisma/client").$Enums.PaymentStatus;
            paidAt: Date | null;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        vendorId: string;
        amountStrk: number;
        status: import(".prisma/client").$Enums.TransactionStatus;
        type: import(".prisma/client").$Enums.TransactionType;
        amountNgn: number;
        rate: number;
        buyerId: string | null;
        sellerId: string | null;
        listingId: string | null;
        virtualAccountNumber: string | null;
        paymentReference: string | null;
        strkTransactionHash: string | null;
        paymentExpiresAt: Date | null;
        completedAt: Date | null;
    }>;
    static verifyStrkTransaction(orderId: string, transactionHash: string): Promise<void>;
    static handleVerificationTimeout(orderId: string): Promise<void>;
    private static notifyTransactionVerified;
    static cancelExpiredOrders(): Promise<number>;
    private static notifyVendorOfNewOrder;
}
//# sourceMappingURL=orderService.d.ts.map