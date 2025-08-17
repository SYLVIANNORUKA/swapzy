"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const handleCastErrorDB = (err) => {
    const message = `Invalid ${err.path}: ${err.value}`;
    const error = new Error(message);
    error.statusCode = 400;
    error.isOperational = true;
    return error;
};
const handleDuplicateFieldsDB = (err) => {
    const value = err.errmsg?.match(/(["'])(\\?.)*?\1/)?.[0];
    const message = `Duplicate field value: ${value}. Please use another value!`;
    const error = new Error(message);
    error.statusCode = 400;
    error.isOperational = true;
    return error;
};
const handleValidationErrorDB = (err) => {
    const errors = Object.values(err.errors).map((el) => el.message);
    const message = `Invalid input data. ${errors.join('. ')}`;
    const error = new Error(message);
    error.statusCode = 400;
    error.isOperational = true;
    return error;
};
const handleJWTError = () => {
    const error = new Error('Invalid token. Please log in again!');
    error.statusCode = 401;
    error.isOperational = true;
    return error;
};
const handleJWTExpiredError = () => {
    const error = new Error('Your token has expired! Please log in again.');
    error.statusCode = 401;
    error.isOperational = true;
    return error;
};
const handlePrismaError = (err) => {
    if (err.code && err.code.startsWith('P')) {
        let error;
        switch (err.code) {
            case 'P2002':
                const target = err.meta?.target || [];
                const message = `Duplicate value for ${target.join(', ')}. Please use another value.`;
                error = new Error(message);
                error.statusCode = 400;
                error.isOperational = true;
                return error;
            case 'P2025':
                error = new Error('Record not found');
                error.statusCode = 404;
                error.isOperational = true;
                return error;
            case 'P2022':
                const column = err.meta?.column || 'unknown column';
                error = new Error(`Database schema error: Missing ${column}. Please contact support.`);
                error.statusCode = 500;
                error.isOperational = true;
                return error;
            case 'P2003':
                error = new Error('Related record not found');
                error.statusCode = 400;
                error.isOperational = true;
                return error;
            default:
                error = new Error(`Database error: ${err.message || 'Unknown database error'}`);
                error.statusCode = 500;
                error.isOperational = true;
                return error;
        }
    }
    if (err.name === 'PrismaClientValidationError') {
        const validationError = new Error('Invalid data provided to database');
        validationError.statusCode = 400;
        validationError.isOperational = true;
        return validationError;
    }
    if (err.name === 'PrismaClientKnownRequestError') {
        const connectionError = new Error('Database connection error');
        connectionError.statusCode = 500;
        connectionError.isOperational = true;
        return connectionError;
    }
    if (err.name && err.name.includes('Prisma')) {
        err.isOperational = true;
    }
    return err;
};
const sendErrorDev = (err, res) => {
    res.status(err.statusCode || 500).json({
        status: err.status || 'error',
        error: err,
        message: err.message,
        stack: err.stack,
    });
};
const sendErrorProd = (err, res) => {
    if (err.isOperational) {
        res.status(err.statusCode || 500).json({
            status: err.status || 'error',
            message: err.message,
        });
    }
    else {
        console.error('ERROR 💥:', err);
        console.error('Error stack:', err.stack);
        console.error('Error name:', err.name);
        console.error('Error message:', err.message);
        res.status(500).json({
            status: 'error',
            message: err.message,
        });
    }
};
const errorHandler = (err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || (err.statusCode < 500 ? 'fail' : 'error');
    if (process.env.NODE_ENV === 'development') {
        sendErrorDev(err, res);
    }
    else {
        let error = { ...err };
        error.message = err.message;
        error.name = err.name;
        if (error.name === 'CastError')
            error = handleCastErrorDB(error);
        if (error.code === 11000)
            error = handleDuplicateFieldsDB(error);
        if (error.name === 'ValidationError')
            error = handleValidationErrorDB(error);
        if (error.name === 'JsonWebTokenError')
            error = handleJWTError();
        if (error.name === 'TokenExpiredError')
            error = handleJWTExpiredError();
        if (error.name?.includes('Prisma') || error.code?.startsWith('P')) {
            error = handlePrismaError(error);
        }
        sendErrorProd(error, res);
    }
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=errorHandler.js.map