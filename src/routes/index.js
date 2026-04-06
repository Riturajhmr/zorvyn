const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../middleware/validate');
const { loginSchema } = require('../validations/joi.schemas');
const authController = require('../controllers/authController');
const userRoutes = require('./user.routes');
const financeRoutes = require('./finance.routes');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'fail', message: 'Too many login attempts, please try again later' },
});

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Obtain JWT
 *     description: Rate limited to 10 requests per 15 minutes per IP.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Authenticated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Too many attempts
 */
router.post('/auth/login', authLimiter, validate(loginSchema), authController.login);

router.use('/users', userRoutes);
router.use('/finance', financeRoutes);

module.exports = router;
