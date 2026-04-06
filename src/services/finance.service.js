const { StatusCodes } = require('http-status-codes');
const mongoose = require('mongoose');
const { ROLES } = require('../constants/roles');
const financeRepository = require('../repositories/finance.repository');
const AppError = require('../utils/appError');

/**
 * Resolves which finance records a caller may access.
 * Non-admins are always scoped to their own `userId` (record owner).
 * Admins may pass `forUserId` to scope; omitting it means all records.
 */
function resolveRecordScope(actor, forUserId) {
  if (actor.role === ROLES.ADMIN) {
    if (forUserId) {
      if (!mongoose.isValidObjectId(forUserId)) {
        throw new AppError('Invalid userId', StatusCodes.BAD_REQUEST);
      }
      return { userId: new mongoose.Types.ObjectId(forUserId) };
    }
    return {};
  }
  if (forUserId && forUserId !== actor.id) {
    throw new AppError('Forbidden', StatusCodes.FORBIDDEN);
  }
  return { userId: new mongoose.Types.ObjectId(actor.id) };
}

function assertCanWrite(actor) {
  if (actor.role === ROLES.VIEWER) {
    throw new AppError('Forbidden', StatusCodes.FORBIDDEN);
  }
}

/**
 * Builds an optional date range filter on the `date` field (inclusive).
 * @param {{ from?: string, to?: string }} range
 */
function dateRangeFilter(range) {
  const filter = {};
  if (range.from) {
    const d = new Date(range.from);
    if (Number.isNaN(d.getTime())) throw new AppError('Invalid from date', StatusCodes.BAD_REQUEST);
    filter.$gte = d;
  }
  if (range.to) {
    const d = new Date(range.to);
    if (Number.isNaN(d.getTime())) throw new AppError('Invalid to date', StatusCodes.BAD_REQUEST);
    filter.$lte = d;
  }
  if (Object.keys(filter).length === 0) return {};
  return { date: filter };
}

/**
 * Lists finance records with pagination, optional filters, and optional text search
 * across **category** and **description** (notes). Default ordering is **createdAt** descending.
 */
async function listRecords(actor, query) {
  const scope = resolveRecordScope(actor, query.userId);
  const range = dateRangeFilter({ from: query.from, to: query.to });
  const filter = { ...scope, ...range };
  if (query.category) filter.category = query.category;
  if (query.type) filter.type = query.type;
  return financeRepository.findMany(filter, {
    page: query.page,
    limit: query.limit,
    search: query.search,
  });
}

async function getRecordById(actor, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid id', StatusCodes.BAD_REQUEST);
  }
  const record = await financeRepository.findById(id);
  if (!record) throw new AppError('Record not found', StatusCodes.NOT_FOUND);
  if (actor.role !== ROLES.ADMIN && String(record.userId) !== actor.id) {
    throw new AppError('Forbidden', StatusCodes.FORBIDDEN);
  }
  return record;
}

async function createRecord(actor, payload) {
  assertCanWrite(actor);
  let ownerId = actor.id;
  if (payload.userId) {
    if (actor.role !== ROLES.ADMIN) {
      throw new AppError('Forbidden', StatusCodes.FORBIDDEN);
    }
    if (!mongoose.isValidObjectId(payload.userId)) {
      throw new AppError('Invalid userId', StatusCodes.BAD_REQUEST);
    }
    ownerId = payload.userId;
  }
  return financeRepository.create({
    userId: ownerId,
    amount: payload.amount,
    type: payload.type,
    category: payload.category,
    date: new Date(payload.date),
    description: payload.description ?? '',
    createdBy: actor.id,
  });
}

async function updateRecord(actor, id, payload) {
  assertCanWrite(actor);
  const record = await financeRepository.findById(id);
  if (!record) throw new AppError('Record not found', StatusCodes.NOT_FOUND);
  await getRecordById(actor, id);
  const filter = {};
  if (actor.role !== ROLES.ADMIN) {
    filter.userId = new mongoose.Types.ObjectId(actor.id);
  }
  const updated = await financeRepository.updateById(id, filter, {
    ...(payload.amount !== undefined && { amount: payload.amount }),
    ...(payload.type !== undefined && { type: payload.type }),
    ...(payload.category !== undefined && { category: payload.category }),
    ...(payload.date !== undefined && { date: new Date(payload.date) }),
    ...(payload.description !== undefined && { description: payload.description }),
  });
  if (!updated) throw new AppError('Record not found', StatusCodes.NOT_FOUND);
  return updated;
}

async function deleteRecord(actor, id) {
  assertCanWrite(actor);
  const record = await financeRepository.findById(id);
  if (!record) throw new AppError('Record not found', StatusCodes.NOT_FOUND);
  const filter = {};
  if (actor.role !== ROLES.ADMIN) {
    filter.userId = new mongoose.Types.ObjectId(actor.id);
  }
  const removed = await financeRepository.deleteById(id, filter);
  if (!removed) throw new AppError('Record not found', StatusCodes.NOT_FOUND);
  return removed;
}

/**
 * Dashboard totals via one aggregation pipeline using `$facet` for income/expense,
 * returning **totalIncome**, **totalExpense**, and **netBalance** in a single object.
 */
async function dashboardSummary(actor, query) {
  const scope = resolveRecordScope(actor, query.userId);
  const range = dateRangeFilter({ from: query.from, to: query.to });
  const match = { ...scope, ...range };
  return financeRepository.aggregateSummary(match);
}

/**
 * Groups totals by calendar month (`YYYY-MM`) and transaction type using `$dateToString`.
 */
async function monthlyTrends(actor, query) {
  const scope = resolveRecordScope(actor, query.userId);
  const range = dateRangeFilter({ from: query.from, to: query.to });
  const match = { ...scope, ...range };
  return financeRepository.aggregateMonthlyTrends(match);
}

module.exports = {
  listRecords,
  getRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
  dashboardSummary,
  monthlyTrends,
};
