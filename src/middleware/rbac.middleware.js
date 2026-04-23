import { AppError } from '../utils/errors.js';
import { roleAllowed } from '../constants/roles.js';

/**
 * @param {string[]} allowedRoles
 */
export function requireRoles(...allowedRoles) {
  return (req, _res, next) => {
    const role = req.auth?.role;
    if (!role) {
      return next(new AppError('FORBIDDEN', 'Role required', 403));
    }
    if (!roleAllowed(role, allowedRoles)) {
      return next(new AppError('FORBIDDEN', 'Insufficient permissions', 403));
    }
    return next();
  };
}
