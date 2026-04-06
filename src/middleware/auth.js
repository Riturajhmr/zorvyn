const jwt = require('jsonwebtoken');
const { StatusCodes } = require('http-status-codes');
const env = require('../config/env');
const userRepository = require('../repositories/user.repository');
const AppError = require('../utils/appError');

async function protect(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Not authenticated', StatusCodes.UNAUTHORIZED));
  }
  const token = header.slice(7);
  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch (e) {
    return next(e);
  }
  const user = await userRepository.findById(decoded.sub);
  if (!user || !user.isActive) {
    return next(new AppError('User no longer available', StatusCodes.UNAUTHORIZED));
  }
  req.user = { id: user.id, role: user.role };
  next();
}

/**
 * @param {...string} roles
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Not authenticated', StatusCodes.UNAUTHORIZED));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Forbidden', StatusCodes.FORBIDDEN));
    }
    next();
  };
}

module.exports = { protect, authorize };
