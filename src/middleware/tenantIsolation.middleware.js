import { AppError } from '../utils/errors.js';
import { ROLES } from '../constants/roles.js';

/**
 * Ensures :restaurantId matches JWT tenant when present.
 * Super admins may access any restaurant via URL param.
 */
export function tenantIsolation(req, _res, next) {
  const paramId = req.params.restaurantId;

  if (req.auth?.role === ROLES.SUPER_ADMIN) {
    if (!paramId) {
      return next(new AppError('BAD_REQUEST', 'restaurantId is required', 400));
    }
    req.tenantId = paramId;
    return next();
  }

  if (!req.auth?.restaurantId) {
    return next(new AppError('FORBIDDEN', 'Tenant context required', 403));
  }
  if (paramId && paramId !== req.auth.restaurantId) {
    return next(new AppError('FORBIDDEN', 'Tenant mismatch', 403));
  }
  req.tenantId = req.auth.restaurantId;
  return next();
}

/** For routes without :restaurantId — sets req.tenantId from JWT only */
export function tenantFromJwt(req, _res, next) {
  if (req.auth?.role === ROLES.SUPER_ADMIN) {
    return next(new AppError('BAD_REQUEST', 'Use tenant-scoped route', 400));
  }
  if (!req.auth?.restaurantId) {
    return next(new AppError('FORBIDDEN', 'Tenant context required', 403));
  }
  req.tenantId = req.auth.restaurantId;
  return next();
}
