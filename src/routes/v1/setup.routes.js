import { Router } from 'express';
import { setupController } from '../../controllers/setup.controller.js';
import { validate } from '../../middleware/index.js';
import { setupSuperAdminBody } from '../../validators/admin.js';

export const setupRoutes = Router();

setupRoutes.post(
  '/super-admin',
  validate(setupSuperAdminBody),
  setupController.createSuperAdmin,
);
