const mongoSanitize = require('mongo-sanitize');

function sanitizeValue(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((v) => sanitizeValue(v));
  if (typeof value === 'object' && value.constructor === Object) {
    return mongoSanitize(value);
  }
  return value;
}

/**
 * Strips keys/operators that enable NoSQL injection (e.g. `$gt`) from body, query, and params.
 */
function sanitizeMongo(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
}

module.exports = sanitizeMongo;
