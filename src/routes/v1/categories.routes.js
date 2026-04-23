import { Router } from 'express';
import { categoryController } from '../../controllers/category.controller.js';
import {
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles,
  validate,
} from '../../middleware/index.js';
import { ROLES } from '../../constants/roles.js';
import { createCategoryBody, patchCategoryBody } from '../../validators/category.js';

export const categoryRoutes = Router({ mergeParams: true });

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

categoryRoutes.post('/', ...write, validate(createCategoryBody), categoryController.create);
categoryRoutes.get('/', ...read, categoryController.list);
categoryRoutes.get('/:categoryId', ...read, categoryController.getOne);
categoryRoutes.patch(
  '/:categoryId',
  ...write,
  validate(patchCategoryBody),
  categoryController.update,
);
categoryRoutes.delete('/:categoryId', ...write, categoryController.remove);
