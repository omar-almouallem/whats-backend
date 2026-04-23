import { Router } from 'express';
import { productController } from '../../controllers/product.controller.js';
import {
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles,
  validate,
} from '../../middleware/index.js';
import { ROLES } from '../../constants/roles.js';
import { createProductBody, patchProductBody } from '../../validators/product.js';

export const productRoutes = Router({ mergeParams: true });

const read = [
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles(ROLES.SUPER_ADMIN, ROLES.OWNER, ROLES.MANAGER, ROLES.STAFF),
];
const write = [
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles(ROLES.SUPER_ADMIN, ROLES.OWNER, ROLES.MANAGER),
];

productRoutes.post('/', ...write, validate(createProductBody), productController.create);
productRoutes.get('/', ...read, productController.list);
productRoutes.get('/:productId', ...read, productController.getOne);
productRoutes.patch(
  '/:productId',
  ...write,
  validate(patchProductBody),
  productController.update,
);
productRoutes.delete('/:productId', ...write, productController.remove);
