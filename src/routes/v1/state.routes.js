import { Router } from 'express';
import { stateController } from '../../controllers/state.controller.js';
import {
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles,
  validate,
} from '../../middleware/index.js';
import { ROLES } from '../../constants/roles.js';
import { putStateBody } from '../../validators/state.js';

export const stateRoutes = Router({ mergeParams: true });

const canView = [
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles(ROLES.SUPER_ADMIN, ROLES.OWNER, ROLES.MANAGER),
];
const canEdit = [
  jwtAuth,
  tenantIsolation,
  ensureActiveRestaurant,
  requireRoles(ROLES.SUPER_ADMIN, ROLES.OWNER, ROLES.MANAGER),
];

stateRoutes.get('/', ...canView, stateController.get);
stateRoutes.put('/', ...canEdit, validate(putStateBody), stateController.put);
