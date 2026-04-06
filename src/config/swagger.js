const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'Finance Data Processing & Access Control API',
    description:
      'JWT + RBAC finance API. Authenticate via `/auth/login`, then use `Authorization: Bearer <token>`.',
    version: '1.0.0',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API v1 (same origin as this server)',
    },
  ],
  tags: [
    { name: 'Auth', description: 'Authentication' },
    { name: 'Users', description: 'User administration (admin only)' },
    { name: 'Finance', description: 'Records and dashboard aggregations' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT from POST /auth/login',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'fail' },
          message: { type: 'string' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password' },
        },
      },
      LoginResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'success' },
          data: {
            type: 'object',
            properties: {
              token: { type: 'string' },
              user: { $ref: '#/components/schemas/User' },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['viewer', 'analyst', 'admin'] },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      FinanceRecord: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          userId: { type: 'string' },
          amount: { type: 'number' },
          type: { type: 'string', enum: ['income', 'expense'] },
          category: { type: 'string' },
          date: { type: 'string', format: 'date-time' },
          description: { type: 'string', description: 'Notes / memo text' },
          createdBy: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      DashboardSummary: {
        type: 'object',
        description: 'Single aggregation result (income/expense facets + net balance)',
        properties: {
          totalIncome: { type: 'number', example: 10000 },
          totalExpense: { type: 'number', example: 3500 },
          netBalance: { type: 'number', example: 6500 },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
};

const options = {
  definition: swaggerDefinition,
  apis: [path.join(__dirname, '../routes/*.js')],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerSpec, swaggerUi };
