import { authService } from '../services/auth.service.js';

export const authController = {
  async register(req, res, next) {
    try {
      const result = await authService.register(req.validated.body);
      res.status(201).json(result);
    } catch (e) {
      next(e);
    }
  },

  async login(req, res, next) {
    try {
      const result = await authService.login(req.validated.body);
      res.json(result);
    } catch (e) {
      next(e);
    }
  },

  async refresh(req, res, next) {
    try {
      const result = await authService.refresh(req.validated.body);
      res.json(result);
    } catch (e) {
      next(e);
    }
  },

  async logout(req, res, next) {
    try {
      await authService.logout(req.auth.sub);
      res.status(204).send();
    } catch (e) {
      next(e);
    }
  },
};
