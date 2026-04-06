const Joi = require('joi');
const { ROLES, ALL_ROLES } = require('../constants/roles');

const objectId = Joi.string().hex().length(24);

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const createUserSchema = Joi.object({
  name: Joi.string().trim().max(120).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  role: Joi.string()
    .valid(...ALL_ROLES)
    .default(ROLES.VIEWER),
});

const updateUserSchema = Joi.object({
  name: Joi.string().trim().max(120),
  email: Joi.string().email(),
  password: Joi.string().min(8),
  role: Joi.string().valid(...ALL_ROLES),
  isActive: Joi.boolean(),
}).min(1);

const listUsersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const userIdParamSchema = Joi.object({
  id: objectId.required(),
});

const userStatusSchema = Joi.object({
  isActive: Joi.boolean().required(),
});

const financeListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(200).default(50),
  userId: objectId,
  category: Joi.string().trim().max(64),
  type: Joi.string().valid('income', 'expense'),
  search: Joi.string().trim().max(200).allow(''),
  from: Joi.string().isoDate(),
  to: Joi.string().isoDate(),
});

const dashboardQuerySchema = Joi.object({
  userId: objectId,
  from: Joi.string().isoDate(),
  to: Joi.string().isoDate(),
});

const createFinanceRecordSchema = Joi.object({
  userId: objectId,
  amount: Joi.number().min(0).required(),
  type: Joi.string().valid('income', 'expense').required(),
  category: Joi.string().trim().max(64).required(),
  date: Joi.date().iso().required(),
  description: Joi.string().trim().max(500).allow(''),
});

const updateFinanceRecordSchema = Joi.object({
  amount: Joi.number().min(0),
  type: Joi.string().valid('income', 'expense'),
  category: Joi.string().trim().max(64),
  date: Joi.date().iso(),
  description: Joi.string().trim().max(500).allow(''),
}).min(1);

const financeIdParamSchema = Joi.object({
  id: objectId.required(),
});

module.exports = {
  loginSchema,
  createUserSchema,
  updateUserSchema,
  listUsersQuerySchema,
  userIdParamSchema,
  userStatusSchema,
  financeListQuerySchema,
  dashboardQuerySchema,
  createFinanceRecordSchema,
  updateFinanceRecordSchema,
  financeIdParamSchema,
};
