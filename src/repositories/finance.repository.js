const FinanceRecord = require('../models/financeRecord.model');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function create(data, options = {}) {
  const doc = new FinanceRecord(data);
  if (options.session) await doc.save({ session: options.session });
  else await doc.save();
  return doc;
}

async function findById(id) {
  return FinanceRecord.findById(id).lean();
}

async function findMany(filter, options = {}) {
  const { page = 1, limit = 50, sort = '-createdAt', search } = options;
  const skip = (page - 1) * limit;
  const query = { ...filter };
  if (search && String(search).trim()) {
    const term = escapeRegex(String(search).trim());
    query.$or = [
      { category: { $regex: term, $options: 'i' } },
      { description: { $regex: term, $options: 'i' } },
    ];
  }
  const [items, total] = await Promise.all([
    FinanceRecord.find(query).sort(sort).skip(skip).limit(limit).lean(),
    FinanceRecord.countDocuments(query),
  ]);
  return { items, total, page, limit };
}

async function updateById(id, filter, update) {
  return FinanceRecord.findOneAndUpdate({ _id: id, ...filter }, update, {
    new: true,
    runValidators: true,
  }).lean();
}

async function deleteById(id, filter) {
  return FinanceRecord.findOneAndDelete({ _id: id, ...filter }).lean();
}

/**
 * Dashboard summary: totalIncome, totalExpense, netBalance via a single `$facet` stage.
 * @param {import('mongoose').FilterQuery<unknown>} match
 */
async function aggregateSummary(match) {
  const [row] = await FinanceRecord.aggregate([
    { $match: match },
    {
      $facet: {
        income: [
          { $match: { type: 'income' } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ],
        expense: [
          { $match: { type: 'expense' } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ],
      },
    },
    {
      $project: {
        totalIncome: { $ifNull: [{ $arrayElemAt: ['$income.total', 0] }, 0] },
        totalExpense: { $ifNull: [{ $arrayElemAt: ['$expense.total', 0] }, 0] },
        netBalance: {
          $subtract: [
            { $ifNull: [{ $arrayElemAt: ['$income.total', 0] }, 0] },
            { $ifNull: [{ $arrayElemAt: ['$expense.total', 0] }, 0] },
          ],
        },
      },
    },
  ]);
  return (
    row || {
      totalIncome: 0,
      totalExpense: 0,
      netBalance: 0,
    }
  );
}

/**
 * Monthly trends grouped by calendar month (YYYY-MM).
 * @param {import('mongoose').FilterQuery<unknown>} match
 */
async function aggregateMonthlyTrends(match) {
  return FinanceRecord.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          month: { $dateToString: { format: '%Y-%m', date: '$date' } },
          type: '$type',
        },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { '_id.month': 1 } },
    {
      $group: {
        _id: '$_id.month',
        breakdown: {
          $push: {
            type: '$_id.type',
            total: '$total',
          },
        },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        month: '$_id',
        breakdown: 1,
        _id: 0,
      },
    },
  ]);
}

module.exports = {
  create,
  findById,
  findMany,
  updateById,
  deleteById,
  aggregateSummary,
  aggregateMonthlyTrends,
};
