"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateTradeRequest = exports.validateUpdateProfile = exports.validateLogin = exports.validateRegister = void 0;
const express_validator_1 = require("express-validator");
exports.validateRegister = [
    (0, express_validator_1.body)('email')
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail(),
    (0, express_validator_1.body)('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    (0, express_validator_1.body)('fullName')
        .trim()
        .notEmpty()
        .withMessage('Full name is required')
        .isLength({ min: 2, max: 50 })
        .withMessage('Full name must be between 2 and 50 characters'),
    (0, express_validator_1.body)('phone')
        .optional()
        .isMobilePhone('any')
        .withMessage('Please provide a valid phone number'),
    (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            const error = new Error(errors.array()[0].msg);
            error.statusCode = 400;
            return next(error);
        }
        next();
    }
];
exports.validateLogin = [
    (0, express_validator_1.body)('email')
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail(),
    (0, express_validator_1.body)('password')
        .notEmpty()
        .withMessage('Password is required'),
    (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            const error = new Error(errors.array()[0].msg);
            error.statusCode = 400;
            return next(error);
        }
        next();
    }
];
exports.validateUpdateProfile = [
    (0, express_validator_1.body)('fullName')
        .optional()
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Full name must be between 2 and 50 characters'),
    (0, express_validator_1.body)('phone')
        .optional()
        .isMobilePhone('any')
        .withMessage('Please provide a valid phone number'),
    (0, express_validator_1.body)('bankAccountName')
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Bank account name must be between 2 and 100 characters'),
    (0, express_validator_1.body)('bankAccountNumber')
        .optional()
        .isNumeric()
        .withMessage('Bank account number must be numeric')
        .isLength({ min: 10, max: 10 })
        .withMessage('Bank account number must be 10 digits'),
    (0, express_validator_1.body)('bankCode')
        .optional()
        .isNumeric()
        .withMessage('Bank code must be numeric')
        .isLength({ min: 3, max: 3 })
        .withMessage('Bank code must be 3 digits'),
    (0, express_validator_1.body)('walletAddress')
        .optional()
        .matches(/^0x[a-fA-F0-9]{40,64}$/)
        .withMessage('Please provide a valid wallet address'),
    (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            const error = new Error(errors.array()[0].msg);
            error.statusCode = 400;
            return next(error);
        }
        next();
    }
];
exports.validateTradeRequest = [
    (0, express_validator_1.body)('vendorId')
        .notEmpty()
        .withMessage('Vendor ID is required'),
    (0, express_validator_1.body)('amountStrk')
        .isFloat({ min: 0.001 })
        .withMessage('STRK amount must be at least 0.001'),
    (0, express_validator_1.body)('walletAddress')
        .optional()
        .matches(/^0x[a-fA-F0-9]{40,64}$/)
        .withMessage('Please provide a valid wallet address'),
    (req, res, next) => {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            const error = new Error(errors.array()[0].msg);
            error.statusCode = 400;
            return next(error);
        }
        next();
    }
];
//# sourceMappingURL=validation.js.map