/**
 * Centralized error handling (validation, duplicate keys, JWT, casts, AppError).
 * Mounted from `server.js` via `middleware/error.js` re-exports.
 */
const { StatusCodes } = require('http-status-codes');
const AppError = require('../utils/appError');
const env = require('../config/env');

function notFoundHandler(req, res, next) {
  next(new AppError(`Cannot find ${req.method} ${req.originalUrl}`, StatusCodes.NOT_FOUND));
}

function normalizeMongoValidation(err) {
  const messages = Object.values(err.errors).map((e) => e.message);
  return new AppError(messages.join('; '), StatusCodes.BAD_REQUEST);
}

function normalizeDuplicateKey(err) {
  const key = err.keyValue ? Object.keys(err.keyValue)[0] : 'field';
  return new AppError(`Duplicate value for ${key}`, StatusCodes.CONFLICT);
}

function globalErrorHandler(err, req, res, next) {
  let error = err;

  if (err.name === 'ValidationError') {
    error = normalizeMongoValidation(err);
  } else if (err.code === 11000) {
    error = normalizeDuplicateKey(err);
  } else if (err.name === 'JsonWebTokenError') {
    error = new AppError('Invalid token', StatusCodes.UNAUTHORIZED);
  } else if (err.name === 'TokenExpiredError') {
    error = new AppError('Token expired', StatusCodes.UNAUTHORIZED);
  } else if (err.name === 'CastError') {
    error = new AppError('Invalid ID format', StatusCodes.BAD_REQUEST);
  }

  const statusCode = error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  const isOperational = error instanceof AppError && error.isOperational;
  const message = isOperational ? error.message : 'Something went wrong';

  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    status: statusCode >= 500 ? 'error' : 'fail',
    message,
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

module.exports = { globalErrorHandler, notFoundHandler };
