import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import emailService from './emailService';

const prisma = new PrismaClient();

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

export class AuthService {
  static async register(data: RegisterData) {
    try {
      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser) {
        if (existingUser.emailVerified) {
          throw new Error('User already exists and is verified');
        } else {
          // User exists but not verified - resend OTP with updated info
          const hashedPassword = await bcrypt.hash(data.password, 10);
          const otp = emailService.generateOTP();
          const otpExpiresAt = emailService.getOTPExpiration();

          // Update existing user with new data and fresh OTP
          const user = await prisma.user.update({
            where: { email: data.email },
            data: {
              password: hashedPassword,
              fullName: data.fullName,
              phone: data.phone,
              otpCode: otp,
              otpExpiresAt,
              otpAttempts: 0, // Reset attempts
            },
          });

          // Send new OTP email
          const emailSent = await emailService.sendOTPEmail(
            user.email,
            otp,
            user.fullName
          );

          if (!emailSent) {
            throw new Error('Failed to send verification email');
          }

          // Return response indicating user should verify
          return {
            message: 'A new verification code has been sent to your email.',
            email: user.email,
            requiresVerification: true,
            isExistingUser: true, // Flag for frontend
          };
        }
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(data.password, 10);

      // Generate OTP
      const otp = emailService.generateOTP();
      const otpExpiresAt = emailService.getOTPExpiration();

      // Create new user (unverified)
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

      // Send OTP email
      const emailSent = await emailService.sendOTPEmail(
        user.email,
        otp,
        user.fullName
      );

      if (!emailSent) {
        throw new Error('Failed to send verification email');
      }

      // Return success message (no token until verified)
      return {
        message: 'Registration successful. Please check your email for verification code.',
        email: user.email,
        requiresVerification: true,
        isExistingUser: false, // Flag for frontend
      };
    } catch (error) {
      throw error;
    }
  }

  static async login(data: LoginData) {
    try {
      // Find user
      const user = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (!user) {
        throw new Error('Invalid credentials');
      }

      // Check password first (even for unverified users to ensure security)
      const isValidPassword = await bcrypt.compare(data.password, user.password);
      if (!isValidPassword) {
        throw new Error('Invalid credentials');
      }

      // Check if email is verified
      if (!user.emailVerified) {
        // Generate new OTP for unverified user
        const otp = emailService.generateOTP();
        const otpExpiresAt = emailService.getOTPExpiration();

        // Update user with new OTP
        await prisma.user.update({
          where: { email: data.email },
          data: {
            otpCode: otp,
            otpExpiresAt,
            otpAttempts: 0, // Reset attempts
          },
        });

        // Send new OTP email
        const emailSent = await emailService.sendOTPEmail(
          user.email,
          otp,
          user.fullName
        );

        if (!emailSent) {
          throw new Error('Failed to send verification email');
        }

        // Return redirect response instead of throwing error
        return {
          isRedirect: true,
          message: 'Please verify your email. A new verification code has been sent.',
          email: user.email,
          requiresVerification: true,
        };
      }

      // Generate tokens for verified users
      const token = this.generateToken(user.id, user.email);
      const refreshToken = this.generateToken(user.id, user.email); // In production, use different expiry

      // Return user without password
      const { password: _, ...userWithoutPassword } = user;
      return {
        user: userWithoutPassword,
        token,
        refreshToken,
      };
    } catch (error) {
      throw error;
    }
  }

  static async verifyOTP(email: string, otp: string) {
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

      // Check if OTP has expired
      if (!user.otpExpiresAt || new Date() > user.otpExpiresAt) {
        throw new Error('OTP has expired');
      }

      // Check attempt limit (max 5 attempts)
      if (user.otpAttempts >= 5) {
        throw new Error('Too many failed attempts. Please request a new OTP.');
      }

      // Verify OTP
      if (user.otpCode !== otp) {
        // Increment failed attempts
        await prisma.user.update({
          where: { email },
          data: {
            otpAttempts: user.otpAttempts + 1,
          },
        });
        throw new Error('Invalid OTP code');
      }

      // Verify user and clear OTP data
      const verifiedUser = await prisma.user.update({
        where: { email },
        data: {
          emailVerified: true,
          otpCode: null,
          otpExpiresAt: null,
          otpAttempts: 0,
        },
      });

      // Send welcome email
      await emailService.sendWelcomeEmail(verifiedUser.email, verifiedUser.fullName);

      // Generate tokens for automatic login
      const token = this.generateToken(verifiedUser.id, verifiedUser.email);
      const refreshToken = this.generateToken(verifiedUser.id, verifiedUser.email); // In production, use different expiry

      // Return user without password
      const { password: _, ...userWithoutPassword } = verifiedUser;
      return {
        user: userWithoutPassword,
        token,
        refreshToken,
        message: 'Email verified successfully',
      };
    } catch (error) {
      throw error;
    }
  }

  static async resendOTP(email: string) {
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

      // Generate new OTP
      const otp = emailService.generateOTP();
      const otpExpiresAt = emailService.getOTPExpiration();

      // Update user with new OTP
      await prisma.user.update({
        where: { email },
        data: {
          otpCode: otp,
          otpExpiresAt,
          otpAttempts: 0,
        },
      });

      // Send new OTP email
      const emailSent = await emailService.sendOTPEmail(
        user.email,
        otp,
        user.fullName
      );

      if (!emailSent) {
        throw new Error('Failed to send verification email');
      }

      return {
        message: 'New verification code sent to your email',
        email: user.email,
      };
    } catch (error) {
      throw error;
    }
  }

  static async getUserById(userId: string) {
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
    } catch (error) {
      throw error;
    }
  }

  static async updateUser(userId: string, data: Partial<RegisterData>) {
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
    } catch (error) {
      throw error;
    }
  }

  static verifyToken(token: string) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as {
        userId: string;
        email: string;
      };
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  static generateToken(userId: string, email: string) {
    return jwt.sign(
      { userId, email },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );
  }
} 