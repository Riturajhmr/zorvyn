const express = require('express');
const { ROLES } = require('../constants/roles');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const financeController = require('../controllers/financeController');
const {
  financeListQuerySchema,
  dashboardQuerySchema,
  createFinanceRecordSchema,
  updateFinanceRecordSchema,
  financeIdParamSchema,
} = require('../validations/joi.schemas');

const router = express.Router();

const readRoles = [ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN];
const writeRoles = [ROLES.ANALYST, ROLES.ADMIN];

router.use(protect);

/**
 * @openapi
 * /finance/dashboard/summary:
 *   get:
 *     tags: [Finance]
 *     summary: Dashboard totals
 *     description: |
 *       Returns **totalIncome**, **totalExpense**, and **netBalance** from one aggregation pipeline
 *       using a single `$facet` stage for income/expense branches, then `$project` for the final object.
 *     parameters:
 *       - in: query
 *         name: userId
 *         description: Scope to a user (admin only)
 *         schema: { type: string, pattern: '^[a-fA-F0-9]{24}$' }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: success }
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       $ref: '#/components/schemas/DashboardSummary'
 *       400:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get(
  '/dashboard/summary',
  authorize(...readRoles),
  validate(dashboardQuerySchema, 'query'),
  financeController.dashboardSummary,
);

/**
 * @openapi
 * /finance/dashboard/monthly-trends:
 *   get:
 *     tags: [Finance]
 *     summary: Monthly aggregates
 *     description: Totals grouped by calendar month (YYYY-MM) and transaction type.
 *     parameters:
 *       - in: query
 *         name: userId
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     trends:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           month: { type: string, example: '2024-01' }
 *                           breakdown:
 *                             type: array
 *                             items:
 *                               type: object
 *                               properties:
 *                                 type: { type: string, enum: [income, expense] }
 *                                 total: { type: number }
 */
router.get(
  '/dashboard/monthly-trends',
  authorize(...readRoles),
  validate(dashboardQuerySchema, 'query'),
  financeController.monthlyTrends,
);

/**
 * @openapi
 * /finance/records:
 *   get:
 *     tags: [Finance]
 *     summary: List finance records
 *     description: |
 *       Pagination via `page` and `limit`. Default sort **createdAt descending** (newest first).
 *       Optional **search** matches **category** or **description** (notes) case-insensitively.
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 200, default: 50 }
 *       - in: query
 *         name: userId
 *         description: Filter by record owner (admin only)
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [income, expense] }
 *       - in: query
 *         name: search
 *         description: Text search on category and description (notes)
 *         schema: { type: string, maxLength: 200 }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Paginated list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string }
 *                 data:
 *                   type: object
 *                   properties:
 *                     items:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/FinanceRecord' }
 *                     total: { type: integer }
 *                     page: { type: integer }
 *                     limit: { type: integer }
 */
router.get(
  '/records',
  authorize(...readRoles),
  validate(financeListQuerySchema, 'query'),
  financeController.listRecords,
);

/**
 * @openapi
 * /finance/records/{id}:
 *   get:
 *     tags: [Finance]
 *     summary: Get record by id
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     record: { $ref: '#/components/schemas/FinanceRecord' }
 *       403:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get(
  '/records/:id',
  authorize(...readRoles),
  validate(financeIdParamSchema, 'params'),
  financeController.getRecord,
);

/**
 * @openapi
 * /finance/records:
 *   post:
 *     tags: [Finance]
 *     summary: Create record
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount, type, category, date]
 *             properties:
 *               userId:
 *                 type: string
 *                 description: Record owner (admin only; defaults to caller)
 *               amount: { type: number, minimum: 0 }
 *               type: { type: string, enum: [income, expense] }
 *               category: { type: string, maxLength: 64 }
 *               date: { type: string, format: date-time }
 *               description: { type: string, maxLength: 500 }
 *     responses:
 *       201:
 *         description: Created
 *       403:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post(
  '/records',
  authorize(...writeRoles),
  validate(createFinanceRecordSchema),
  financeController.createRecord,
);

/**
 * @openapi
 * /finance/records/{id}:
 *   patch:
 *     tags: [Finance]
 *     summary: Update record
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount: { type: number, minimum: 0 }
 *               type: { type: string, enum: [income, expense] }
 *               category: { type: string }
 *               date: { type: string, format: date-time }
 *               description: { type: string }
 *     responses:
 *       200:
 *         description: Updated
 *       403:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.patch(
  '/records/:id',
  authorize(...writeRoles),
  validate(financeIdParamSchema, 'params'),
  validate(updateFinanceRecordSchema),
  financeController.updateRecord,
);

/**
 * @openapi
 * /finance/records/{id}:
 *   delete:
 *     tags: [Finance]
 *     summary: Delete record
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204:
 *         description: No content
 *       403:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.delete(
  '/records/:id',
  authorize(...writeRoles),
  validate(financeIdParamSchema, 'params'),
  financeController.deleteRecord,
);

module.exports = router;
