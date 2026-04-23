import { Router } from 'express';
import { authController } from '../../controllers/auth.controller.js';
import { jwtAuth, validate } from '../../middleware/index.js';
import { loginBody, refreshBody, registerBody } from '../../validators/auth.js';

export const authRoutes = Router();

authRoutes.post('/register', validate(registerBody), authController.register);
authRoutes.post('/login', validate(loginBody), authController.login);
authRoutes.post('/refresh', validate(refreshBody), authController.refresh);
authRoutes.post('/logout', jwtAuth, authController.logout);
