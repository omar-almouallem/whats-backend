import { stateService } from '../services/state.service.js';

export const stateController = {
  async get(req, res, next) {
    try {
      const { waId } = req.query;
      if (!waId) {
        return res.status(422).json({
          error: { code: 'VALIDATION_ERROR', message: 'waId query required' },
        });
      }
      const session = await stateService.getSession(req.params.restaurantId, String(waId));
      res.json(session || null);
    } catch (e) {
      next(e);
    }
  },

  async put(req, res, next) {
    try {
      const { waId } = req.query;
      if (!waId) {
        return res.status(422).json({
          error: { code: 'VALIDATION_ERROR', message: 'waId query required' },
        });
      }
      const saved = await stateService.upsertSession(
        req.params.restaurantId,
        String(waId),
        req.validated.body,
      );
      res.json(saved);
    } catch (e) {
      next(e);
    }
  },
};
