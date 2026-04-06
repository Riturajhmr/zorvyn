const jwt = require('jsonwebtoken');
const { StatusCodes } = require('http-status-codes');
const env = require('../config/env');
const userRepository = require('../repositories/user.repository');
const AppError = require('../utils/appError');

async function login(email, password) {
  const user = await userRepository.findByEmail(email, { withPassword: true });
  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password', StatusCodes.UNAUTHORIZED);
  }
  const ok = await user.comparePassword(password);
  if (!ok) {
    throw new AppError('Invalid email or password', StatusCodes.UNAUTHORIZED);
  }
  const token = jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
  return { token, user: user.toJSON() };
}

module.exports = { login };
