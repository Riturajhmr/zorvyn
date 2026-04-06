const { StatusCodes } = require('http-status-codes');
const AppError = require('../utils/appError');

/**
 * Joi validation middleware. Mutates `req[source]` with validated + stripped values.
 * @param {import('joi').ObjectSchema} schema
 * @param {'body'|'query'|'params'} [source='body']
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      const message = error.details.map((d) => d.message).join('; ');
      return next(new AppError(message, StatusCodes.BAD_REQUEST));
    }
    req[source] = value;
    next();
  };
}

module.exports = validate;
