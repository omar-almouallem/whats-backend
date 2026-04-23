import { restaurantService } from '../services/restaurant.service.js';

export const restaurantController = {
  async getOne(req, res, next) {
    try {
      const doc = await restaurantService.getById(req.params.restaurantId);
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },

  async update(req, res, next) {
    try {
      const doc = await restaurantService.update(
        req.params.restaurantId,
        req.validated.body,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },

  async remove(req, res, next) {
    try {
      const doc = await restaurantService.softDelete(req.params.restaurantId);
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },
};
