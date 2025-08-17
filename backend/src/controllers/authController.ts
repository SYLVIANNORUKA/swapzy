import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import { AppError } from '../middleware/errorHandler';

export const authController = {
  register: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, fullName, phone } = req.body;

      // Validate required fields
      if (!email || !password || !fullName) {
        const error = new Error('Email, password, and full name are required') as AppError;
        error.statusCode = 400;
        return next(error);
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        const error = new Error('Invalid email format') as AppError;
        error.statusCode = 400;
        return next(error);
      }

      // Validate password length
      if (password.length < 6) {
        const error = new Error('Password must be at least 6 characters long') as AppError;
        error.statusCode = 400;
        return next(error);
      }

      const result = await AuthService.register({
        email,
        password,
        fullName,
        phone,
      });

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: result,
      });
    } catch (error: any) {
      if (error.message === 'User already exists') {
        const appError = new Error(error.message) as AppError;
        appError.statusCode = 400;
        return next(appError);
      }
      next(error);
    }
  },

  login: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;

      // Validate required fields
      if (!email || !password) {
        const error = new Error('Email and password are required') as AppError;
        error.statusCode = 400;
        return next(error);
      }

      const result = await AuthService.login({ email, password });

      // Handle redirect case (unverified email)
      if (result.isRedirect) {
        return res.json({
          success: true,
          message: result.message,
          data: result,
        });
      }

      // Handle normal login
      res.json({
        success: true,
        message: 'Login successful',
        data: result,
      });
    } catch (error: any) {
      if (error.message === 'Invalid credentials') {
        const appError = new Error(error.message) as AppError;
        appError.statusCode = 401;
        return next(appError);
      }
      next(error);
    }
  },

  refresh: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        const error = new Error('Refresh token is required') as AppError;
        error.statusCode = 400;
        return next(error);
      }

      // Verify refresh token
      const decoded = AuthService.verifyToken(refreshToken);
      
      // Get user data
      const user = await AuthService.getUserById(decoded.userId);
      
      // Generate new tokens
      const newToken = AuthService.generateToken(user.id, user.email);
      const newRefreshToken = AuthService.generateToken(user.id, user.email); // In production, use different expiry
      
      res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: {
          user,
          token: newToken,
          refreshToken: newRefreshToken,
        },
      });
    } catch (error: any) {
      const appError = new Error('Invalid refresh token') as AppError;
      appError.statusCode = 401;
      next(appError);
    }
  },

  logout: async (req: Request, res: Response, next: NextFunction) => {
    try {
      // In a real application, you might want to blacklist the token
      // For now, we'll just return success
      res.json({
        success: true,
        message: 'Logged out successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  getProfile: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user.userId;
      
      const user = await AuthService.getUserById(userId);
      
      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },

  updateProfile: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user.userId;
      const { fullName, phone, bankAccountName, bankAccountNumber, bankCode, walletAddress } = req.body;

      const updatedUser = await AuthService.updateUser(userId, {
        fullName,
        phone,
        bankAccountName,
        bankAccountNumber,
        bankCode,
        walletAddress,
      });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: updatedUser,
      });
    } catch (error) {
      next(error);
    }
  },

  verifyOTP: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, otp } = req.body;

      // Validate required fields
      if (!email || !otp) {
        const error = new Error('Email and OTP are required') as AppError;
        error.statusCode = 400;
        return next(error);
      }

      // Validate OTP format (6 digits)
      if (!/^\d{6}$/.test(otp)) {
        const error = new Error('OTP must be 6 digits') as AppError;
        error.statusCode = 400;
        return next(error);
      }

      const result = await AuthService.verifyOTP(email, otp);

      res.json({
        success: true,
        message: result.message,
        data: {
          user: result.user,
          token: result.token,
        },
      });
    } catch (error: any) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      next(appError);
    }
  },

  resendOTP: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;

      // Validate required field
      if (!email) {
        const error = new Error('Email is required') as AppError;
        error.statusCode = 400;
        return next(error);
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        const error = new Error('Invalid email format') as AppError;
        error.statusCode = 400;
        return next(error);
      }

      const result = await AuthService.resendOTP(email);

      res.json({
        success: true,
        message: result.message,
        data: {
          email: result.email,
        },
      });
    } catch (error: any) {
      const appError = new Error(error.message) as AppError;
      appError.statusCode = 400;
      next(appError);
    }
  },
}; 