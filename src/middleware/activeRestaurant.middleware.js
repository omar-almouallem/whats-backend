import { Restaurant } from '../models/Restaurant.js';
import { ROLES } from '../constants/roles.js';
import { assertRestaurantOperational } from '../services/restaurantEntitlement.service.js';

/**
 * After tenantIsolation: block staff/manager API when subscription is not operational.
 * Super admins bypass (support / migration).
 */
export async function ensureActiveRestaurant(req, _res, next) {
  try {
    const id = req.params.restaurantId || req.tenantId;
    if (!id) return next();
    if (req.auth?.role === ROLES.SUPER_ADMIN) {
      return next();
    }
    const restaurant = await Restaurant.findOne({ _id: id, deletedAt: null }).lean();
    assertRestaurantOperational(restaurant);
    return next();
  } catch (e) {
    return next(e);
  }
}
