import { Router } from 'express';
import { orderController } from '../../controllers/order.controller.js';
import {
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles,
  validate,
} from '../../middleware/index.js';
import { ROLES } from '../../constants/roles.js';
import {
  createOrderBody,
  patchOrderBody,
  patchOrderStatusBody,
} from '../../validators/order.js';

export const orderRoutes = Router({ mergeParams: true });

const staff = [
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles(ROLES.SUPER_ADMIN, ROLES.OWNER, ROLES.MANAGER, ROLES.STAFF),
];

orderRoutes.post('/', ...staff, validate(createOrderBody), orderController.create);
orderRoutes.get('/', ...staff, orderController.list);
orderRoutes.get('/:orderId', ...staff, orderController.getOne);
orderRoutes.patch('/:orderId', ...staff, validate(patchOrderBody), orderController.update);
orderRoutes.patch(
  '/:orderId/status',
  ...staff,
  validate(patchOrderStatusBody),
  orderController.updateStatus,
);
orderRoutes.delete(
  '/:orderId',
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles(ROLES.SUPER_ADMIN, ROLES.OWNER, ROLES.MANAGER),
  orderController.remove,
);
