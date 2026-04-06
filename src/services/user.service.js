const mongoose = require('mongoose');
const { StatusCodes } = require('http-status-codes');
const { ROLES } = require('../constants/roles');
const userRepository = require('../repositories/user.repository');
const auditRepository = require('../repositories/audit.repository');
const AppError = require('../utils/appError');

function assertAdmin(actorRole) {
  if (actorRole !== ROLES.ADMIN) {
    throw new AppError('Forbidden', StatusCodes.FORBIDDEN);
  }
}

async function listUsers(actorRole, query) {
  assertAdmin(actorRole);
  return userRepository.findMany({}, query);
}

async function getUserById(actorRole, id) {
  assertAdmin(actorRole);
  const user = await userRepository.findById(id);
  if (!user) throw new AppError('User not found', StatusCodes.NOT_FOUND);
  return user;
}

async function createUser(actorRole, payload) {
  assertAdmin(actorRole);
  return userRepository.create(payload);
}

async function updateUser(actorRole, id, payload) {
  assertAdmin(actorRole);
  const existing = await userRepository.findById(id);
  if (!existing) throw new AppError('User not found', StatusCodes.NOT_FOUND);

  if (payload.password) {
    const doc = await userRepository.findById(id, { withPassword: true });
    doc.name = payload.name ?? doc.name;
    doc.email = payload.email ?? doc.email;
    doc.role = payload.role ?? doc.role;
    doc.isActive = payload.isActive ?? doc.isActive;
    doc.password = payload.password;
    await doc.save();
    return doc.toJSON();
  }

  const patch = {
    ...(payload.name !== undefined && { name: payload.name }),
    ...(payload.email !== undefined && { email: payload.email }),
    ...(payload.role !== undefined && { role: payload.role }),
    ...(payload.isActive !== undefined && { isActive: payload.isActive }),
  };
  const updated = await userRepository.updateById(id, patch);
  return updated;
}

async function softDeleteUser(actorRole, id) {
  assertAdmin(actorRole);
  const deleted = await userRepository.softDeleteById(id);
  if (!deleted) throw new AppError('User not found', StatusCodes.NOT_FOUND);
  return deleted;
}

/**
 * Updates a user's active flag and writes an audit row in the same MongoDB transaction.
 * Requires a replica set (or sharded cluster) for transactions; in standalone MongoDB this will error at runtime.
 *
 * @param {string} actorRole
 * @param {string} actorId
 * @param {string} targetUserId
 * @param {boolean} isActive
 */
async function updateUserStatusWithAudit(actorRole, actorId, targetUserId, isActive) {
  assertAdmin(actorRole);
  const session = await mongoose.startSession();
  try {
    let resultUser;
    await session.withTransaction(async () => {
      const updated = await userRepository.updateById(
        targetUserId,
        { isActive },
        { session },
      );
      if (!updated) {
        throw new AppError('User not found', StatusCodes.NOT_FOUND);
      }
      await auditRepository.create(
        {
          actorId,
          action: 'USER_STATUS_UPDATED',
          targetUserId,
          metadata: { isActive },
        },
        { session },
      );
      resultUser = updated;
    });
    return resultUser;
  } finally {
    await session.endSession();
  }
}

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  softDeleteUser,
  updateUserStatusWithAudit,
};
