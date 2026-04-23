import { isAppError } from '../utils/errors.js';

export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.message || 'Validation failed',
        ...(err.errors ? { details: err.errors } : {}),
      },
    });
  }
  if (err && typeof err === 'object' && err.code === 11000) {
    return res.status(409).json({
      error: {
        code: 'DUPLICATE_KEY',
        message: 'Duplicate key violation',
        details: err.keyValue || undefined,
      },
    });
  }
  if (isAppError(err)) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
  }

  const status = err.status || 500;
  const message =
    status === 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';

  return res.status(status).json({
    error: {
      code: 'INTERNAL_ERROR',
      message,
    },
  });
}
