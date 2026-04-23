import { Router } from 'express';
import { adminController } from '../../controllers/admin.controller.js';
import { jwtAuth, requireRoles, validate } from '../../middleware/index.js';
import { ROLES } from '../../constants/roles.js';
import { createRestaurantAdminBody } from '../../validators/admin.js';

export const adminRoutes = Router();

adminRoutes.use(jwtAuth);

adminRoutes.get(
  '/restaurants',
  requireRoles(ROLES.SUPER_ADMIN),
  adminController.listRestaurants,
);
adminRoutes.post(
  '/restaurants',
  requireRoles(ROLES.SUPER_ADMIN),
  validate(createRestaurantAdminBody),
  adminController.createRestaurant,
);
