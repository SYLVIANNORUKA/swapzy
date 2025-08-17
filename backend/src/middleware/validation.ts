import { Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { AppError } from './errorHandler';

export const validateRegister = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Full name must be between 2 and 50 characters'),
  body('phone')
    .optional()
    .isMobilePhone('any')
    .withMessage('Please provide a valid phone number'),
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error(errors.array()[0].msg) as AppError;
      error.statusCode = 400;
      return next(error);
    }
    next();
  }
];

export const validateLogin = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error(errors.array()[0].msg) as AppError;
      error.statusCode = 400;
      return next(error);
    }
    next();
  }
];

export const validateUpdateProfile = [
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Full name must be between 2 and 50 characters'),
  body('phone')
    .optional()
    .isMobilePhone('any')
    .withMessage('Please provide a valid phone number'),
  body('bankAccountName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Bank account name must be between 2 and 100 characters'),
  body('bankAccountNumber')
    .optional()
    .isNumeric()
    .withMessage('Bank account number must be numeric')
    .isLength({ min: 10, max: 10 })
    .withMessage('Bank account number must be 10 digits'),
  body('bankCode')
    .optional()
    .isNumeric()
    .withMessage('Bank code must be numeric')
    .isLength({ min: 3, max: 3 })
    .withMessage('Bank code must be 3 digits'),
  body('walletAddress')
    .optional()
    .matches(/^0x[a-fA-F0-9]{40,64}$/)
    .withMessage('Please provide a valid wallet address'),
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error(errors.array()[0].msg) as AppError;
      error.statusCode = 400;
      return next(error);
    }
    next();
  }
];

export const validateTradeRequest = [
  body('vendorId')
    .notEmpty()
    .withMessage('Vendor ID is required'),
  body('amountStrk')
    .isFloat({ min: 0.001 })
    .withMessage('STRK amount must be at least 0.001'),
  body('walletAddress')
    .optional()
    .matches(/^0x[a-fA-F0-9]{40,64}$/)
    .withMessage('Please provide a valid wallet address'),
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const error = new Error(errors.array()[0].msg) as AppError;
      error.statusCode = 400;
      return next(error);
    }
    next();
  }
]; 