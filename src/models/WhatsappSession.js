import mongoose from 'mongoose';

const WhatsappSessionSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    branchId: { type: String, default: null },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomerUser', default: null },
    whatsapp: {
      waId: { type: String, required: true },
      phoneE164: { type: String, default: null },
    },
    state: { type: String, required: true, index: true },
    context: { type: mongoose.Schema.Types.Mixed, default: {} },
    draftOrder: { type: mongoose.Schema.Types.Mixed, default: null },
    correlation: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    version: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, collection: 'whatsapp_sessions' },
);

WhatsappSessionSchema.index({ restaurantId: 1, 'whatsapp.waId': 1 }, { unique: true });
WhatsappSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const WhatsappSession = mongoose.model('WhatsappSession', WhatsappSessionSchema);
