"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const emailService_1 = __importDefault(require("./emailService"));
const prisma = new client_1.PrismaClient();
class AuthService {
    static async register(data) {
        try {
            const existingUser = await prisma.user.findUnique({
                where: { email: data.email },
            });
            if (existingUser) {
                if (existingUser.emailVerified) {
                    throw new Error('User already exists and is verified');
                }
                else {
                    const hashedPassword = await bcryptjs_1.default.hash(data.password, 10);
                    const otp = emailService_1.default.generateOTP();
                    const otpExpiresAt = emailService_1.default.getOTPExpiration();
                    const user = await prisma.user.update({
                        where: { email: data.email },
                        data: {
                            password: hashedPassword,
                            fullName: data.fullName,
                            phone: data.phone,
                            otpCode: otp,
                            otpExpiresAt,
                            otpAttempts: 0,
                        },
                    });
                    const emailSent = await emailService_1.default.sendOTPEmail(user.email, otp, user.fullName);
                    if (!emailSent) {
                        throw new Error('Failed to send verification email');
                    }
                    return {
                        message: 'A new verification code has been sent to your email.',
                        email: user.email,
                        requiresVerification: true,
                        isExistingUser: true,
                    };
                }
            }
            const hashedPassword = await bcryptjs_1.default.hash(data.password, 10);
            const otp = emailService_1.default.generateOTP();
            const otpExpiresAt = emailService_1.default.getOTPExpiration();
            const user = await prisma.user.create({
                data: {
                    email: data.email,
                    password: hashedPassword,
                    fullName: data.fullName,
                    phone: data.phone,
                    otpCode: otp,
                    otpExpiresAt,
                    otpAttempts: 0,
                    emailVerified: false,
                },
            });
            const emailSent = await emailService_1.default.sendOTPEmail(user.email, otp, user.fullName);
            if (!emailSent) {
                throw new Error('Failed to send verification email');
            }
            return {
                message: 'Registration successful. Please check your email for verification code.',
                email: user.email,
                requiresVerification: true,
                isExistingUser: false,
            };
        }
        catch (error) {
            throw error;
        }
    }
    static async login(data) {
        try {
            const user = await prisma.user.findUnique({
                where: { email: data.email },
            });
            if (!user) {
                throw new Error('Invalid credentials');
            }
            const isValidPassword = await bcryptjs_1.default.compare(data.password, user.password);
            if (!isValidPassword) {
                throw new Error('Invalid credentials');
            }
            if (!user.emailVerified) {
                const otp = emailService_1.default.generateOTP();
                const otpExpiresAt = emailService_1.default.getOTPExpiration();
                await prisma.user.update({
                    where: { email: data.email },
                    data: {
                        otpCode: otp,
                        otpExpiresAt,
                        otpAttempts: 0,
                    },
                });
                const emailSent = await emailService_1.default.sendOTPEmail(user.email, otp, user.fullName);
                if (!emailSent) {
                    throw new Error('Failed to send verification email');
                }
                return {
                    isRedirect: true,
                    message: 'Please verify your email. A new verification code has been sent.',
                    email: user.email,
                    requiresVerification: true,
                };
            }
            const token = this.generateToken(user.id, user.email);
            const refreshToken = this.generateToken(user.id, user.email);
            const { password: _, ...userWithoutPassword } = user;
            return {
                user: userWithoutPassword,
                token,
                refreshToken,
            };
        }
        catch (error) {
            throw error;
        }
    }
    static async verifyOTP(email, otp) {
        try {
            const user = await prisma.user.findUnique({
                where: { email },
            });
            if (!user) {
                throw new Error('User not found');
            }
            if (user.emailVerified) {
                throw new Error('Email already verified');
            }
            if (!user.otpExpiresAt || new Date() > user.otpExpiresAt) {
                throw new Error('OTP has expired');
            }
            if (user.otpAttempts >= 5) {
                throw new Error('Too many failed attempts. Please request a new OTP.');
            }
            if (user.otpCode !== otp) {
                await prisma.user.update({
                    where: { email },
                    data: {
                        otpAttempts: user.otpAttempts + 1,
                    },
                });
                throw new Error('Invalid OTP code');
            }
            const verifiedUser = await prisma.user.update({
                where: { email },
                data: {
                    emailVerified: true,
                    otpCode: null,
                    otpExpiresAt: null,
                    otpAttempts: 0,
                },
            });
            await emailService_1.default.sendWelcomeEmail(verifiedUser.email, verifiedUser.fullName);
            const token = this.generateToken(verifiedUser.id, verifiedUser.email);
            const refreshToken = this.generateToken(verifiedUser.id, verifiedUser.email);
            const { password: _, ...userWithoutPassword } = verifiedUser;
            return {
                user: userWithoutPassword,
                token,
                refreshToken,
                message: 'Email verified successfully',
            };
        }
        catch (error) {
            throw error;
        }
    }
    static async resendOTP(email) {
        try {
            const user = await prisma.user.findUnique({
                where: { email },
            });
            if (!user) {
                throw new Error('User not found');
            }
            if (user.emailVerified) {
                throw new Error('Email already verified');
            }
            const otp = emailService_1.default.generateOTP();
            const otpExpiresAt = emailService_1.default.getOTPExpiration();
            await prisma.user.update({
                where: { email },
                data: {
                    otpCode: otp,
                    otpExpiresAt,
                    otpAttempts: 0,
                },
            });
            const emailSent = await emailService_1.default.sendOTPEmail(user.email, otp, user.fullName);
            if (!emailSent) {
                throw new Error('Failed to send verification email');
            }
            return {
                message: 'New verification code sent to your email',
                email: user.email,
            };
        }
        catch (error) {
            throw error;
        }
    }
    static async getUserById(userId) {
        try {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    email: true,
                    fullName: true,
                    phone: true,
                    bankAccountName: true,
                    bankAccountNumber: true,
                    bankCode: true,
                    walletAddress: true,
                    kycStatus: true,
                    isActive: true,
                    emailVerified: true,
                    isVendor: true,
                    paystackCustomerId: true,
                    paystackCustomerCode: true,
                    createdAt: true,
                    updatedAt: true,
                    vendor: {
                        select: {
                            id: true,
                            approvalStatus: true,
                            reputationScore: true,
                            totalTransactions: true,
                            isActive: true,
                            paystackAccountNumber: true,
                            paystackAccountName: true,
                            paystackBankName: true,
                            paystackBankId: true,
                            paystackAccountId: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
            });
            if (!user) {
                throw new Error('User not found');
            }
            return user;
        }
        catch (error) {
            throw error;
        }
    }
    static async updateUser(userId, data) {
        try {
            const user = await prisma.user.update({
                where: { id: userId },
                data,
                select: {
                    id: true,
                    email: true,
                    fullName: true,
                    phone: true,
                    bankAccountName: true,
                    bankAccountNumber: true,
                    bankCode: true,
                    walletAddress: true,
                    kycStatus: true,
                    isActive: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            return user;
        }
        catch (error) {
            throw error;
        }
    }
    static verifyToken(token) {
        try {
            return jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET || 'fallback-secret');
        }
        catch (error) {
            throw new Error('Invalid token');
        }
    }
    static generateToken(userId, email) {
        return jsonwebtoken_1.default.sign({ userId, email }, process.env.JWT_SECRET || 'fallback-secret', { expiresIn: '7d' });
    }
}
exports.AuthService = AuthService;
//# sourceMappingURL=authService.js.map