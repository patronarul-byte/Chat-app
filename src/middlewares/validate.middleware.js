const ApiError = require('../utils/ApiError');

/**
 * Factory middleware for Joi schema validation.
 * @param {object} schema   - Joi schema with optional body / query / params keys
 * @param {'body'|'query'|'params'} [target='body'] - Part of req to validate
 */
const validate = (schema, target = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[target], {
      abortEarly: false,
      stripUnknown: true,
      errors: { wrap: { label: false } },
    });

    if (error) {
      const errors = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message,
      }));
      return next(ApiError.badRequest('Validation failed', errors));
    }

    req[target] = value; // replace with sanitized / stripped value
    next();
  };
};

module.exports = validate;
