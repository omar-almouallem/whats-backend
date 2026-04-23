import { adminService } from '../services/admin.service.js';

export const adminController = {
  async listRestaurants(_req, res, next) {
    try {
      const rows = await adminService.listRestaurants();
      res.json(rows);
    } catch (e) {
      next(e);
    }
  },

  async createRestaurant(req, res, next) {
    try {
      const result = await adminService.createRestaurantWithOwner(req.validated.body);
      res.status(201).json(result);
    } catch (e) {
      next(e);
    }
  },
};
