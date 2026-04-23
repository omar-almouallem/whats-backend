import mongoose from 'mongoose';
import { WhatsappSession } from '../models/WhatsappSession.js';
import { AppError } from '../utils/errors.js';

export const integrationService = {
  /**
   * Records outbound messages n8n will send to WhatsApp Cloud API (audit + correlation).
   */
  async recordOutgoing({ restaurantId, waId, messages, correlationId }) {
    if (!mongoose.isValidObjectId(restaurantId)) {
      throw new AppError('VALIDATION_ERROR', 'Invalid restaurantId', 422);
    }
    const session = await WhatsappSession.findOne({
      restaurantId,
      'whatsapp.waId': waId,
    });
    const entry = {
      at: new Date(),
      correlationId: correlationId || null,
      messages,
    };
    if (session) {
      const log = session.correlation?.outboundLog || [];
      log.push(entry);
      session.correlation = {
        ...session.correlation,
        outboundLog: log.slice(-25),
        lastOutboundAt: new Date(),
      };
      await session.save();
    }
    return {
      ok: true,
      recorded: Boolean(session),
      /** Hint shape for Meta WhatsApp Cloud API message sends */
      meta: {
        channel: 'whatsapp',
        suggestion: 'Map `kind:text` to `{ type: \"text\", text: { body } }` per Cloud API.',
      },
    };
  },
};
