import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import { AppError } from './errorHandler';

export interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
  };
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      const error = new Error('Authorization header is required') as AppError;
      error.statusCode = 401;
      return next(error);
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      const error = new Error('Token is required') as AppError;
      error.statusCode = 401;
      return next(error);
    }

    const decoded = AuthService.verifyToken(token);
    (req as AuthenticatedRequest).user = decoded;
    
    next();
  } catch (error) {
    const appError = new Error('Invalid or expired token') as AppError;
    appError.statusCode = 401;
    next(appError);
  }
};

export const optionalAuth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader) {
      const token = authHeader.split(' ')[1];
      
      if (token) {
        const decoded = AuthService.verifyToken(token);
        (req as AuthenticatedRequest).user = decoded;
      }
    }
    
    next();
  } catch (error) {
    // For optional auth, we don't throw error if token is invalid
    // Just continue without setting user
    next();
  }
}; 