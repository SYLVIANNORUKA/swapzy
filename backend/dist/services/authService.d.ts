interface RegisterData {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    bankAccountName?: string;
    bankAccountNumber?: string;
    bankCode?: string;
    walletAddress?: string;
}
interface LoginData {
    email: string;
    password: string;
}
export declare class AuthService {
    static register(data: RegisterData): Promise<{
        message: string;
        email: string;
        requiresVerification: boolean;
        isExistingUser: boolean;
    }>;
    static login(data: LoginData): Promise<{
        isRedirect: boolean;
        message: string;
        email: string;
        requiresVerification: boolean;
        user?: undefined;
        token?: undefined;
        refreshToken?: undefined;
    } | {
        user: {
            email: string;
            id: string;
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
        token: string;
        refreshToken: string;
        isRedirect?: undefined;
        message?: undefined;
        email?: undefined;
        requiresVerification?: undefined;
    }>;
    static verifyOTP(email: string, otp: string): Promise<{
        user: {
            email: string;
            id: string;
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
        token: string;
        refreshToken: string;
        message: string;
    }>;
    static resendOTP(email: string): Promise<{
        message: string;
        email: string;
    }>;
    static getUserById(userId: string): Promise<{
        email: string;
        id: string;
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
        createdAt: Date;
        updatedAt: Date;
        vendor: {
            id: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            approvalStatus: import(".prisma/client").$Enums.ApprovalStatus;
            reputationScore: number;
            totalTransactions: number;
            paystackAccountNumber: string | null;
            paystackAccountName: string | null;
            paystackBankName: string | null;
            paystackBankId: number | null;
            paystackAccountId: number | null;
        } | null;
    }>;
    static updateUser(userId: string, data: Partial<RegisterData>): Promise<{
        email: string;
        id: string;
        phone: string | null;
        fullName: string;
        bankAccountName: string | null;
        bankAccountNumber: string | null;
        bankCode: string | null;
        walletAddress: string | null;
        kycStatus: import(".prisma/client").$Enums.KycStatus;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    static verifyToken(token: string): {
        userId: string;
        email: string;
    };
    static generateToken(userId: string, email: string): string;
}
export {};
//# sourceMappingURL=authService.d.ts.map