import { Router } from 'express';
import { restaurantController } from '../../controllers/restaurant.controller.js';
import { categoryRoutes } from './categories.routes.js';
import { productRoutes } from './products.routes.js';
import { orderRoutes } from './orders.routes.js';
import { stateRoutes } from './state.routes.js';
import {
  jwtAuth,
  tenantIsolation,
  requireRoles,
  validate,
  ensureActiveRestaurant,
} from '../../middleware/index.js';
import { ROLES } from '../../constants/roles.js';
import { patchRestaurantBody } from '../../validators/restaurant.js';

export const restaurantRoutes = Router();

restaurantRoutes.use('/:restaurantId/categories', categoryRoutes);
restaurantRoutes.use('/:restaurantId/products', productRoutes);
restaurantRoutes.use('/:restaurantId/orders', orderRoutes);
restaurantRoutes.use('/:restaurantId/state', stateRoutes);

const readTenant = [
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles(ROLES.SUPER_ADMIN, ROLES.OWNER, ROLES.MANAGER, ROLES.STAFF),
];

restaurantRoutes.get('/:restaurantId', ...readTenant, restaurantController.getOne);
restaurantRoutes.patch(
  '/:restaurantId',
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles(ROLES.SUPER_ADMIN, ROLES.OWNER, ROLES.MANAGER),
  validate(patchRestaurantBody),
  restaurantController.update,
);
restaurantRoutes.delete(
  '/:restaurantId',
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles(ROLES.SUPER_ADMIN, ROLES.OWNER),
  restaurantController.remove,
);
