import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { AppError } from '../utils/errors.js';

/**
 * Verifies access JWT and sets req.auth
 */
export function jwtAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('UNAUTHORIZED', 'Missing bearer token', 401));
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, config.jwt.accessSecret, {
      algorithms: ['HS256'],
    });
    if (payload.typ !== 'access') {
      return next(new AppError('UNAUTHORIZED', 'Invalid token type', 401));
    }
    req.auth = {
      sub: String(payload.sub),
      restaurantId:
        payload.restaurantId != null ? String(payload.restaurantId) : null,
      role: String(payload.role),
    };
    return next();
  } catch {
    return next(new AppError('UNAUTHORIZED', 'Invalid or expired token', 401));
  }
}
