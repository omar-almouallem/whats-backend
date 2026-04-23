import { Router } from 'express';
import { authRoutes } from './auth.routes.js';
import { restaurantRoutes } from './restaurants.routes.js';
import { integrationRoutes } from './integration.routes.js';
import { adminRoutes } from './admin.routes.js';
import { setupRoutes } from './setup.routes.js';

export const v1Router = Router();

v1Router.use('/auth', authRoutes);
v1Router.use('/setup', setupRoutes);
v1Router.use('/admin', adminRoutes);
v1Router.use('/restaurants', restaurantRoutes);
v1Router.use('/integration', integrationRoutes);
