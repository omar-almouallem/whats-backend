import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

/**
 * @param {import('zod').ZodSchema} schema
 * @param {'body'|'query'|'params'} source
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    try {
      const parsed = schema.parse(req[source]);
      req.validated = { ...(req.validated ?? {}), [source]: parsed };
      return next();
    } catch (e) {
      if (e instanceof ZodError) {
        return next(
          new AppError('VALIDATION_ERROR', 'Invalid request', 422, e.flatten()),
        );
      }
      return next(e);
    }
  };
}
