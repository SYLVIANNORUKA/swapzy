import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';

export interface AppError extends Error {
  statusCode?: number;
  status?: string;
  isOperational?: boolean;
}

const handleCastErrorDB = (err: any): AppError => {
  const message = `Invalid ${err.path}: ${err.value}`;
  const error = new Error(message) as AppError;
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

const handleDuplicateFieldsDB = (err: any): AppError => {
  const value = err.errmsg?.match(/(["'])(\\?.)*?\1/)?.[0];
  const message = `Duplicate field value: ${value}. Please use another value!`;
  const error = new Error(message) as AppError;
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

const handleValidationErrorDB = (err: any): AppError => {
  const errors = Object.values(err.errors).map((el: any) => el.message);
  const message = `Invalid input data. ${errors.join('. ')}`;
  const error = new Error(message) as AppError;
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

const handleJWTError = (): AppError => {
  const error = new Error('Invalid token. Please log in again!') as AppError;
  error.statusCode = 401;
  error.isOperational = true;
  return error;
};

const handleJWTExpiredError = (): AppError => {
  const error = new Error('Your token has expired! Please log in again.') as AppError;
  error.statusCode = 401;
  error.isOperational = true;
  return error;
};

const handlePrismaError = (err: any): AppError => {
  // Handle Prisma known request errors
  if (err.code && err.code.startsWith('P')) {
    let error: AppError;
    
    switch (err.code) {
      case 'P2002':
        const target = err.meta?.target as string[] || [];
        const message = `Duplicate value for ${target.join(', ')}. Please use another value.`;
        error = new Error(message) as AppError;
        error.statusCode = 400;
        error.isOperational = true;
        return error;
        
      case 'P2025':
        error = new Error('Record not found') as AppError;
        error.statusCode = 404;
        error.isOperational = true;
        return error;
        
      case 'P2022':
        // Handle missing column error
        const column = err.meta?.column || 'unknown column';
        error = new Error(`Database schema error: Missing ${column}. Please contact support.`) as AppError;
        error.statusCode = 500;
        error.isOperational = true;
        return error;
        
      case 'P2003':
        // Foreign key constraint failed
        error = new Error('Related record not found') as AppError;
        error.statusCode = 400;
        error.isOperational = true;
        return error;
        
      default:
        error = new Error(`Database error: ${err.message || 'Unknown database error'}`) as AppError;
        error.statusCode = 500;
        error.isOperational = true;
        return error;
    }
  }
  
  // Handle validation errors
  if (err.name === 'PrismaClientValidationError') {
    const validationError = new Error('Invalid data provided to database') as AppError;
    validationError.statusCode = 400;
    validationError.isOperational = true;
    return validationError;
  }

  // Handle connection errors
  if (err.name === 'PrismaClientKnownRequestError') {
    const connectionError = new Error('Database connection error') as AppError;
    connectionError.statusCode = 500;
    connectionError.isOperational = true;
    return connectionError;
  }

  // Mark as operational if it's any Prisma error
  if (err.name && err.name.includes('Prisma')) {
    err.isOperational = true;
  }

  return err;
};

const sendErrorDev = (err: AppError, res: Response) => {
  res.status(err.statusCode || 500).json({
    status: err.status || 'error',
    error: err,
    message: err.message,
    stack: err.stack,
  });
};

const sendErrorProd = (err: AppError, res: Response) => {
  // TEMPORARY: Always show error details for debugging
  console.error('ERROR 💥:', err);
  console.error('Error stack:', err.stack);
  console.error('Error name:', err.name);
  console.error('Error message:', err.message);
  console.error('Error code:', (err as any).code);
  console.error('Error isOperational:', err.isOperational);
  
  // For now, always return the actual error message for debugging
  res.status(err.statusCode || 500).json({
    status: err.status || 'error',
    message: err.message,
    // Temporary debugging info
    errorName: err.name,
    errorCode: (err as any).code,
    isOperational: err.isOperational
  });
};

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || (err.statusCode < 500 ? 'fail' : 'error');

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, res);
  } else {
    let error = { ...err };
    error.message = err.message;
    error.name = err.name;

    if (error.name === 'CastError') error = handleCastErrorDB(error);
    if ((error as any).code === 11000) error = handleDuplicateFieldsDB(error);
    if (error.name === 'ValidationError') error = handleValidationErrorDB(error);
    if (error.name === 'JsonWebTokenError') error = handleJWTError();
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();
    
    // Handle Prisma errors - this should come after copying properties
    if (error.name?.includes('Prisma') || (error as any).code?.startsWith('P')) {
      error = handlePrismaError(error);
    }

    sendErrorProd(error, res);
  }
};