const AuditLog = require('../models/auditLog.model');

async function create(data, options = {}) {
  const doc = new AuditLog(data);
  if (options.session) await doc.save({ session: options.session });
  else await doc.save();
  return doc;
}

module.exports = { create };
