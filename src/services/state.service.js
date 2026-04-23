import { WhatsappSession } from '../models/WhatsappSession.js';
import { AppError } from '../utils/errors.js';
import { config } from '../config/index.js';

function sessionTtlMs() {
  const h = Number(config.whatsappSessionTtlHours) || 72;
  return Math.max(1, h) * 3600 * 1000;
}

export const SESSION_STATES = {
  GREETING: 'greeting',
  MENU_ROOT: 'menu_root',
  CATEGORY_BROWSE: 'category_browse',
  PRODUCT_DETAIL: 'product_detail',
  CUSTOMIZE_OPTIONS: 'customize_options',
  CART_REVIEW: 'cart_review',
  FULFILLMENT_PICK: 'fulfillment_pick',
  ADDRESS_CAPTURE: 'address_capture',
  CONFIRM: 'confirm',
  AWAITING_PAYMENT: 'awaiting_payment',
  CLOSED: 'closed',
  HUMAN_HANDOFF: 'human_handoff',
  BLOCKED: 'blocked',
  ERROR_RECOVERY: 'error_recovery',
};

function defaultExpiresAt() {
  return new Date(Date.now() + sessionTtlMs());
}

export const stateService = {
  async getSession(restaurantId, waId) {
    return WhatsappSession.findOne({
      restaurantId,
      'whatsapp.waId': waId,
    }).lean();
  },

  async upsertSession(restaurantId, waId, patch, { userId = null, profileName = '' } = {}) {
    const expiresAt = patch.expiresAt || defaultExpiresAt();
    const base = {
      restaurantId,
      whatsapp: { waId, phoneE164: patch.phoneE164 ?? null },
      state: patch.state || SESSION_STATES.GREETING,
      context: patch.context || {},
      draftOrder: patch.draftOrder ?? { lineItems: [] },
      correlation: patch.correlation || {},
      version: patch.version ?? 0,
      expiresAt,
    };
    if (userId) base.userId = userId;

    const existing = await WhatsappSession.findOne({
      restaurantId,
      'whatsapp.waId': waId,
    });

    if (!existing) {
      const created = await WhatsappSession.create({
        ...base,
        userId,
      });
      return created.toObject();
    }

    if (patch.version != null && existing.version !== patch.version) {
      throw new AppError('CONFLICT', 'Session version mismatch', 409);
    }

    existing.state = patch.state ?? existing.state;
    existing.context =
      patch.context !== undefined ? patch.context : existing.context;
    existing.draftOrder =
      patch.draftOrder !== undefined ? patch.draftOrder : existing.draftOrder;
    existing.correlation =
      patch.correlation !== undefined
        ? { ...(existing.correlation || {}), ...patch.correlation }
        : existing.correlation;
    existing.expiresAt = expiresAt;
    existing.version = (existing.version || 0) + 1;
    if (userId) existing.userId = userId;
    await existing.save();
    return existing.toObject();
  },

  async deleteSession(restaurantId, waId) {
    await WhatsappSession.deleteOne({ restaurantId, 'whatsapp.waId': waId });
    return { ok: true };
  },

  async ensureSessionDoc(restaurantId, waId, userId) {
    let doc = await WhatsappSession.findOne({ restaurantId, 'whatsapp.waId': waId });
    if (!doc) {
      doc = await WhatsappSession.create({
        restaurantId,
        userId,
        whatsapp: { waId },
        state: SESSION_STATES.GREETING,
        context: {},
        draftOrder: { lineItems: [] },
        correlation: {},
        version: 0,
        expiresAt: defaultExpiresAt(),
      });
    } else {
      doc.expiresAt = defaultExpiresAt();
      if (userId && !doc.userId) doc.userId = userId;
      await doc.save();
    }
    return doc;
  },
};
