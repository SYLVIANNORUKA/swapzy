"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ListingService = void 0;
const client_1 = require("@prisma/client");
const exchangeRateService_1 = require("./exchangeRateService");
const prisma = new client_1.PrismaClient();
class ListingService {
    static async createListing(vendorId, listingData) {
        try {
            const vendor = await prisma.vendor.findUnique({
                where: { id: vendorId },
                include: {
                    user: {
                        include: {
                            userAccounts: {
                                where: {
                                    isActive: true,
                                },
                            },
                        },
                    },
                },
            });
            if (!vendor) {
                throw new Error('Vendor not found');
            }
            if (!vendor.isActive) {
                throw new Error('Vendor account is not active');
            }
            if (!vendor.user.userAccounts || vendor.user.userAccounts.length === 0) {
                throw new Error('You must add at least one bank account before creating listings');
            }
            if (!vendor.user.walletAddress) {
                throw new Error('You must set your wallet address before creating listings');
            }
            const rateValidation = await exchangeRateService_1.ExchangeRateService.validateVendorRate(listingData.rate);
            if (!rateValidation.isValid) {
                throw new Error(rateValidation.message);
            }
            if (listingData.minAmount <= 0 || listingData.maxAmount <= 0) {
                throw new Error('Minimum and maximum amounts must be greater than 0');
            }
            if (listingData.minAmount >= listingData.maxAmount) {
                throw new Error('Minimum amount must be less than maximum amount');
            }
            const listing = await prisma.listing.create({
                data: {
                    vendorId,
                    orderType: listingData.orderType,
                    rate: listingData.rate,
                    minAmount: listingData.minAmount,
                    maxAmount: listingData.maxAmount,
                },
                include: {
                    vendor: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    fullName: true,
                                    email: true,
                                },
                            },
                        },
                    },
                },
            });
            return listing;
        }
        catch (error) {
            throw error;
        }
    }
    static async getAllListings(filters) {
        try {
            const where = {
                isActive: true,
                vendor: {
                    isActive: true,
                },
            };
            if (filters?.orderType) {
                where.orderType = filters.orderType;
            }
            if (filters?.minRate) {
                where.rate = { ...where.rate, gte: filters.minRate };
            }
            if (filters?.maxRate) {
                where.rate = { ...where.rate, lte: filters.maxRate };
            }
            if (filters?.minAmount) {
                where.minAmount = { ...where.minAmount, gte: filters.minAmount };
            }
            if (filters?.maxAmount) {
                where.maxAmount = { ...where.maxAmount, lte: filters.maxAmount };
            }
            let orderBy = { createdAt: 'desc' };
            if (filters?.sortBy) {
                switch (filters.sortBy) {
                    case 'rate':
                        orderBy = { rate: filters.sortOrder || 'asc' };
                        break;
                    case 'reputation':
                        orderBy = { vendor: { reputationScore: filters.sortOrder || 'desc' } };
                        break;
                    case 'created':
                        orderBy = { createdAt: filters.sortOrder || 'desc' };
                        break;
                }
            }
            const listings = await prisma.listing.findMany({
                where,
                orderBy,
                include: {
                    vendor: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    fullName: true,
                                },
                            },
                        },
                    },
                },
            });
            return listings;
        }
        catch (error) {
            throw error;
        }
    }
    static async getVendorListings(vendorId) {
        try {
            const listings = await prisma.listing.findMany({
                where: { vendorId },
                orderBy: { createdAt: 'desc' },
                include: {
                    vendor: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    fullName: true,
                                },
                            },
                        },
                    },
                },
            });
            return listings;
        }
        catch (error) {
            throw error;
        }
    }
    static async updateListing(listingId, vendorId, updateData) {
        try {
            const existingListing = await prisma.listing.findUnique({
                where: { id: listingId },
                include: { vendor: true },
            });
            if (!existingListing) {
                throw new Error('Listing not found');
            }
            if (existingListing.vendorId !== vendorId) {
                throw new Error('Unauthorized to update this listing');
            }
            if (updateData.rate) {
                const rateValidation = await exchangeRateService_1.ExchangeRateService.validateVendorRate(updateData.rate);
                if (!rateValidation.isValid) {
                    throw new Error(rateValidation.message);
                }
            }
            const minAmount = updateData.minAmount || existingListing.minAmount;
            const maxAmount = updateData.maxAmount || existingListing.maxAmount;
            if (minAmount >= maxAmount) {
                throw new Error('Minimum amount must be less than maximum amount');
            }
            const updatedListing = await prisma.listing.update({
                where: { id: listingId },
                data: updateData,
                include: {
                    vendor: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    fullName: true,
                                },
                            },
                        },
                    },
                },
            });
            return updatedListing;
        }
        catch (error) {
            throw error;
        }
    }
    static async deleteListing(listingId, vendorId) {
        try {
            const existingListing = await prisma.listing.findUnique({
                where: { id: listingId },
            });
            if (!existingListing) {
                throw new Error('Listing not found');
            }
            if (existingListing.vendorId !== vendorId) {
                throw new Error('Unauthorized to delete this listing');
            }
            await prisma.listing.delete({
                where: { id: listingId },
            });
            return { message: 'Listing deleted successfully' };
        }
        catch (error) {
            throw error;
        }
    }
    static async getListingById(listingId) {
        try {
            const listing = await prisma.listing.findUnique({
                where: { id: listingId },
                include: {
                    vendor: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    fullName: true,
                                },
                            },
                        },
                    },
                },
            });
            if (!listing) {
                throw new Error('Listing not found');
            }
            return listing;
        }
        catch (error) {
            throw error;
        }
    }
}
exports.ListingService = ListingService;
//# sourceMappingURL=listingService.js.map