"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorService = void 0;
const client_1 = require("@prisma/client");
const paystackService_1 = require("./paystackService");
const prisma = new client_1.PrismaClient();
class VendorService {
    static async becomeVendor(userId) {
        try {
            const existingVendor = await prisma.vendor.findUnique({
                where: { userId },
            });
            if (existingVendor) {
                throw new Error('User already has a vendor profile');
            }
            const user = await prisma.user.findUnique({
                where: { id: userId },
            });
            if (!user) {
                throw new Error('User not found');
            }
            if (user.paystackCustomerId) {
                throw new Error('User already has Paystack integration');
            }
            if (!user.phone) {
                throw new Error('Phone number is required to become a vendor. Please update your profile with a valid phone number.');
            }
            const nameParts = user.fullName.split(' ');
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';
            const paystackCustomer = await paystackService_1.PaystackService.createCustomer(user.email, firstName, lastName, user.phone);
            const dedicatedAccount = await paystackService_1.PaystackService.createDedicatedAccount(paystackCustomer.id, 'wema-bank', user.phone);
            const result = await prisma.$transaction(async (tx) => {
                const updatedUser = await tx.user.update({
                    where: { id: userId },
                    data: {
                        isVendor: true,
                        paystackCustomerId: paystackCustomer.id,
                        paystackCustomerCode: paystackCustomer.customer_code,
                    },
                });
                const vendor = await tx.vendor.create({
                    data: {
                        userId,
                        approvalStatus: 'PENDING',
                        paystackAccountNumber: dedicatedAccount.account_number,
                        paystackAccountName: dedicatedAccount.account_name,
                        paystackBankName: dedicatedAccount.bank.name,
                        paystackBankId: dedicatedAccount.bank.id,
                        paystackAccountId: dedicatedAccount.id,
                    },
                    include: {
                        user: {
                            select: {
                                id: true,
                                email: true,
                                fullName: true,
                                kycStatus: true,
                                isActive: true,
                                isVendor: true,
                                paystackCustomerId: true,
                                paystackCustomerCode: true,
                                createdAt: true,
                                updatedAt: true,
                            },
                        },
                    },
                });
                return { updatedUser, vendor };
            });
            return {
                user: result.updatedUser,
                vendor: result.vendor,
                paystackCustomer,
                dedicatedAccount,
            };
        }
        catch (error) {
            throw error;
        }
    }
    static async getAllVendors() {
        try {
            const vendors = await prisma.vendor.findMany({
                where: {
                    approvalStatus: 'APPROVED',
                    isActive: true,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            fullName: true,
                            kycStatus: true,
                            isActive: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
                orderBy: {
                    reputationScore: 'desc',
                },
            });
            return vendors;
        }
        catch (error) {
            throw error;
        }
    }
    static async getVendorById(vendorId) {
        try {
            const vendor = await prisma.vendor.findUnique({
                where: { id: vendorId },
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            fullName: true,
                            kycStatus: true,
                            isActive: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
            });
            if (!vendor) {
                throw new Error('Vendor not found');
            }
            return vendor;
        }
        catch (error) {
            throw error;
        }
    }
    static async updateVendor(vendorId, updateData) {
        try {
            const vendor = await prisma.vendor.update({
                where: { id: vendorId },
                data: updateData,
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            fullName: true,
                            kycStatus: true,
                            isActive: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
            });
            return vendor;
        }
        catch (error) {
            throw error;
        }
    }
    static async getVendorByUserId(userId) {
        try {
            const vendor = await prisma.vendor.findUnique({
                where: { userId },
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            fullName: true,
                            kycStatus: true,
                            isActive: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
            });
            return vendor;
        }
        catch (error) {
            throw error;
        }
    }
    static async updateVendorReputation(vendorId, rating) {
        try {
            const vendor = await prisma.vendor.findUnique({
                where: { id: vendorId },
            });
            if (!vendor) {
                throw new Error('Vendor not found');
            }
            const totalRating = vendor.reputationScore * vendor.totalTransactions + rating;
            const newTotalTransactions = vendor.totalTransactions + 1;
            const newReputationScore = totalRating / newTotalTransactions;
            const updatedVendor = await prisma.vendor.update({
                where: { id: vendorId },
                data: {
                    reputationScore: newReputationScore,
                    totalTransactions: newTotalTransactions,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            fullName: true,
                            kycStatus: true,
                            isActive: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
            });
            return updatedVendor;
        }
        catch (error) {
            throw error;
        }
    }
    static async searchVendors(query) {
        try {
            const where = {
                approvalStatus: 'APPROVED',
                isActive: true,
            };
            if (query.search) {
                where.businessName = {
                    contains: query.search,
                    mode: 'insensitive',
                };
            }
            if (query.minRate) {
                where.strkRatePerNaira = {
                    ...where.strkRatePerNaira,
                    gte: query.minRate,
                };
            }
            if (query.maxRate) {
                where.strkRatePerNaira = {
                    ...where.strkRatePerNaira,
                    lte: query.maxRate,
                };
            }
            if (query.minAmount) {
                where.minAmount = {
                    ...where.minAmount,
                    gte: query.minAmount,
                };
            }
            if (query.maxAmount) {
                where.maxAmount = {
                    ...where.maxAmount,
                    lte: query.maxAmount,
                };
            }
            let orderBy = { reputationScore: 'desc' };
            if (query.sortBy) {
                switch (query.sortBy) {
                    case 'reputation':
                        orderBy = { reputationScore: query.sortOrder || 'desc' };
                        break;
                    case 'rate':
                        orderBy = { strkRatePerNaira: query.sortOrder || 'asc' };
                        break;
                    case 'transactions':
                        orderBy = { totalTransactions: query.sortOrder || 'desc' };
                        break;
                }
            }
            const vendors = await prisma.vendor.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            fullName: true,
                            kycStatus: true,
                            isActive: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
                orderBy,
            });
            return vendors;
        }
        catch (error) {
            throw error;
        }
    }
}
exports.VendorService = VendorService;
//# sourceMappingURL=vendorService.js.map