"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.optionalAuth = exports.authenticateToken = void 0;
const authService_1 = require("../services/authService");
const authenticateToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            const error = new Error('Authorization header is required');
            error.statusCode = 401;
            return next(error);
        }
        const token = authHeader.split(' ')[1];
        if (!token) {
            const error = new Error('Token is required');
            error.statusCode = 401;
            return next(error);
        }
        const decoded = authService_1.AuthService.verifyToken(token);
        req.user = decoded;
        next();
    }
    catch (error) {
        const appError = new Error('Invalid or expired token');
        appError.statusCode = 401;
        next(appError);
    }
};
exports.authenticateToken = authenticateToken;
const optionalAuth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader) {
            const token = authHeader.split(' ')[1];
            if (token) {
                const decoded = authService_1.AuthService.verifyToken(token);
                req.user = decoded;
            }
        }
        next();
    }
    catch (error) {
        next();
    }
};
exports.optionalAuth = optionalAuth;
//# sourceMappingURL=auth.js.map