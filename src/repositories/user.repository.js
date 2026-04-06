const User = require('../models/user.model');

function notDeletedFilter(extra = {}) {
  return { deletedAt: null, ...extra };
}

async function create(data) {
  return User.create(data);
}

async function findById(id, options = {}) {
  const q = User.findOne(notDeletedFilter({ _id: id }));
  if (options.withPassword) q.select('+password');
  return q;
}

async function findByEmail(email, options = {}) {
  const q = User.findOne(notDeletedFilter({ email: email.toLowerCase() }));
  if (options.withPassword) q.select('+password');
  return q;
}

async function findMany(filter = {}, options = {}) {
  const { page = 1, limit = 20, sort = '-createdAt' } = options;
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    User.find(notDeletedFilter(filter)).sort(sort).skip(skip).limit(limit).lean(),
    User.countDocuments(notDeletedFilter(filter)),
  ]);
  return { items, total, page, limit };
}

async function updateById(id, update, options = {}) {
  return User.findOneAndUpdate(notDeletedFilter({ _id: id }), update, {
    new: true,
    runValidators: true,
    ...options,
  });
}

async function softDeleteById(id) {
  return User.findOneAndUpdate(
    notDeletedFilter({ _id: id }),
    { deletedAt: new Date(), isActive: false },
    { new: true },
  );
}

module.exports = {
  create,
  findById,
  findByEmail,
  findMany,
  updateById,
  softDeleteById,
};
