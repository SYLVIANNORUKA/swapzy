"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = void 0;
const authService_1 = require("../services/authService");
exports.authController = {
    register: async (req, res, next) => {
        try {
            const { email, password, fullName, phone } = req.body;
            if (!email || !password || !fullName) {
                const error = new Error('Email, password, and full name are required');
                error.statusCode = 400;
                return next(error);
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                const error = new Error('Invalid email format');
                error.statusCode = 400;
                return next(error);
            }
            if (password.length < 6) {
                const error = new Error('Password must be at least 6 characters long');
                error.statusCode = 400;
                return next(error);
            }
            const result = await authService_1.AuthService.register({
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
        }
        catch (error) {
            if (error.message === 'User already exists') {
                const appError = new Error(error.message);
                appError.statusCode = 400;
                return next(appError);
            }
            next(error);
        }
    },
    login: async (req, res, next) => {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                const error = new Error('Email and password are required');
                error.statusCode = 400;
                return next(error);
            }
            const result = await authService_1.AuthService.login({ email, password });
            if (result.isRedirect) {
                return res.json({
                    success: true,
                    message: result.message,
                    data: result,
                });
            }
            res.json({
                success: true,
                message: 'Login successful',
                data: result,
            });
        }
        catch (error) {
            if (error.message === 'Invalid credentials') {
                const appError = new Error(error.message);
                appError.statusCode = 401;
                return next(appError);
            }
            next(error);
        }
    },
    refresh: async (req, res, next) => {
        try {
            const { refreshToken } = req.body;
            if (!refreshToken) {
                const error = new Error('Refresh token is required');
                error.statusCode = 400;
                return next(error);
            }
            const decoded = authService_1.AuthService.verifyToken(refreshToken);
            const user = await authService_1.AuthService.getUserById(decoded.userId);
            const newToken = authService_1.AuthService.generateToken(user.id, user.email);
            const newRefreshToken = authService_1.AuthService.generateToken(user.id, user.email);
            res.json({
                success: true,
                message: 'Token refreshed successfully',
                data: {
                    user,
                    token: newToken,
                    refreshToken: newRefreshToken,
                },
            });
        }
        catch (error) {
            const appError = new Error('Invalid refresh token');
            appError.statusCode = 401;
            next(appError);
        }
    },
    logout: async (req, res, next) => {
        try {
            res.json({
                success: true,
                message: 'Logged out successfully',
            });
        }
        catch (error) {
            next(error);
        }
    },
    getProfile: async (req, res, next) => {
        try {
            const userId = req.user.userId;
            const user = await authService_1.AuthService.getUserById(userId);
            res.json({
                success: true,
                data: user,
            });
        }
        catch (error) {
            next(error);
        }
    },
    updateProfile: async (req, res, next) => {
        try {
            const userId = req.user.userId;
            const { fullName, phone, bankAccountName, bankAccountNumber, bankCode, walletAddress } = req.body;
            const updatedUser = await authService_1.AuthService.updateUser(userId, {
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
        }
        catch (error) {
            next(error);
        }
    },
    verifyOTP: async (req, res, next) => {
        try {
            const { email, otp } = req.body;
            if (!email || !otp) {
                const error = new Error('Email and OTP are required');
                error.statusCode = 400;
                return next(error);
            }
            if (!/^\d{6}$/.test(otp)) {
                const error = new Error('OTP must be 6 digits');
                error.statusCode = 400;
                return next(error);
            }
            const result = await authService_1.AuthService.verifyOTP(email, otp);
            res.json({
                success: true,
                message: result.message,
                data: {
                    user: result.user,
                    token: result.token,
                },
            });
        }
        catch (error) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            next(appError);
        }
    },
    resendOTP: async (req, res, next) => {
        try {
            const { email } = req.body;
            if (!email) {
                const error = new Error('Email is required');
                error.statusCode = 400;
                return next(error);
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                const error = new Error('Invalid email format');
                error.statusCode = 400;
                return next(error);
            }
            const result = await authService_1.AuthService.resendOTP(email);
            res.json({
                success: true,
                message: result.message,
                data: {
                    email: result.email,
                },
            });
        }
        catch (error) {
            const appError = new Error(error.message);
            appError.statusCode = 400;
            next(appError);
        }
    },
};
//# sourceMappingURL=authController.js.map