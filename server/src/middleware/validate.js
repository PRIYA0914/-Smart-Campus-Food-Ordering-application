/**
 * Request validation middleware using Joi schemas.
 *
 * Usage:
 *   router.post('/register', validate(registerSchema), controller)
 *
 * Design decisions:
 * - Validates req.body by default (POST/PUT/PATCH operations).
 * - `abortEarly: false` collects ALL errors, not just the first.
 *   Better UX: the client can fix all issues at once.
 * - `stripUnknown: true` silently removes extra fields, preventing
 *   mass assignment attacks (e.g., injecting { role: 'admin' }).
 * - Transforms Joi error details into our standard ValidationError
 *   format for consistent API responses.
 */

const { ValidationError } = require('../errors');

/**
 * Create a validation middleware for a Joi schema.
 * @param {import('joi').ObjectSchema} schema - Joi validation schema
 * @param {'body'|'query'|'params'} [source='body'] - Request property to validate
 * @returns {import('express').RequestHandler}
 */
const validate = (schema, source = 'body') => {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      errors: { wrap: { label: false } },
    });

    if (error) {
      const details = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      return next(new ValidationError('Validation failed', details));
    }

    // Replace req[source] with sanitized/transformed value
    req[source] = value;
    return next();
  };
};

module.exports = validate;
