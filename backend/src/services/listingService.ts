import { PrismaClient } from '@prisma/client';
import { ExchangeRateService } from './exchangeRateService';

const prisma = new PrismaClient();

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

export class ListingService {
  // Create a new listing for a vendor
  static async createListing(vendorId: string, listingData: CreateListingData) {
    try {
      // Validate vendor exists and is active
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

      // Check if vendor has at least one active bank account
      if (!vendor.user.userAccounts || vendor.user.userAccounts.length === 0) {
        throw new Error('You must add at least one bank account before creating listings');
      }

      // Check if vendor has set wallet address
      if (!vendor.user.walletAddress) {
        throw new Error('You must set your wallet address before creating listings');
      }

      // Validate rate is within allowed limits
      const rateValidation = await ExchangeRateService.validateVendorRate(listingData.rate);
      if (!rateValidation.isValid) {
        throw new Error(rateValidation.message);
      }

      // Validate amounts
      if (listingData.minAmount <= 0 || listingData.maxAmount <= 0) {
        throw new Error('Minimum and maximum amounts must be greater than 0');
      }

      if (listingData.minAmount >= listingData.maxAmount) {
        throw new Error('Minimum amount must be less than maximum amount');
      }

      // Create the listing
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
    } catch (error) {
      throw error;
    }
  }

  // Get all active listings (public)
  static async getAllListings(filters?: {
    orderType?: 'BUY' | 'SELL';
    minRate?: number;
    maxRate?: number;
    minAmount?: number;
    maxAmount?: number;
    sortBy?: 'rate' | 'created' | 'reputation';
    sortOrder?: 'asc' | 'desc';
  }) {
    try {
      const where: any = {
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

      let orderBy: any = { createdAt: 'desc' };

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
    } catch (error) {
      throw error;
    }
  }

  // Get listings for a specific vendor
  static async getVendorListings(vendorId: string) {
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
    } catch (error) {
      throw error;
    }
  }

  // Update a listing
  static async updateListing(listingId: string, vendorId: string, updateData: UpdateListingData) {
    try {
      // Check if listing belongs to vendor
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

      // Validate rate if provided
      if (updateData.rate) {
        const rateValidation = await ExchangeRateService.validateVendorRate(updateData.rate);
        if (!rateValidation.isValid) {
          throw new Error(rateValidation.message);
        }
      }

      // Validate amounts if provided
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
    } catch (error) {
      throw error;
    }
  }

  // Delete a listing
  static async deleteListing(listingId: string, vendorId: string) {
    try {
      // Check if listing belongs to vendor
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
    } catch (error) {
      throw error;
    }
  }

  // Get a single listing by ID
  static async getListingById(listingId: string) {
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
    } catch (error) {
      throw error;
    }
  }
} 