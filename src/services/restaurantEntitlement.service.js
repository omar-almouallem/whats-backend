import { AppError } from '../utils/errors.js';

/** Statuses that may operate ordering + staff dashboard (subscription OK). */
const OPERATIONAL_STATUSES = new Set(['active', 'trial']);

/**
 * Blocks churned/suspended restaurants from taking orders or staff mutations.
 * WhatsApp + customer-facing flows should always call this.
 */
export function assertRestaurantOperational(restaurant) {
  if (!restaurant) {
    throw new AppError('NOT_FOUND', 'Restaurant not found', 404);
  }
  if (restaurant.deletedAt) {
    throw new AppError('NOT_FOUND', 'Restaurant not found', 404);
  }
  if (!OPERATIONAL_STATUSES.has(restaurant.status)) {
    throw new AppError(
      'SUBSCRIPTION_INACTIVE',
      'This restaurant is not accepting orders right now.',
      403,
    );
  }
}

export function isOperationalStatus(status) {
  return OPERATIONAL_STATUSES.has(status);
}
