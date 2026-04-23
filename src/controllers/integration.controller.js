import { whatsappFlowService } from '../services/whatsappFlow.service.js';
import { integrationService } from '../services/integration.service.js';

export const integrationController = {
  async whatsappIngest(req, res, next) {
    try {
      const result = await whatsappFlowService.processIngest(req.validated.body);
      res.json({
        duplicate: result.duplicate,
        replies: result.replies,
        session: result.session,
        order: result.order,
      });
    } catch (e) {
      next(e);
    }
  },

  async whatsappOutgoing(req, res, next) {
    try {
      const { restaurantId, waId, messages, correlationId } = req.validated.body;
      const result = await integrationService.recordOutgoing({
        restaurantId,
        waId,
        messages,
        correlationId,
      });
      res.json(result);
    } catch (e) {
      next(e);
    }
  },
};
