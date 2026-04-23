import mongoose from 'mongoose';

const CustomerUserSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    branchId: { type: String, default: null },
    whatsapp: {
      waId: { type: String, required: true },
      profileName: { type: String, default: '' },
      lastSeenAt: { type: Date, default: null },
    },
    phoneE164: { type: String, default: null },
    marketingOptIn: { type: Boolean, default: false },
    tags: { type: [String], default: [] },
    stats: {
      orderCount: { type: Number, default: 0 },
      lifetimeSpendMinor: { type: Number, default: 0 },
      lastOrderAt: { type: Date, default: null },
    },
  },
  { timestamps: true, collection: 'users' },
);

CustomerUserSchema.index({ restaurantId: 1, 'whatsapp.waId': 1 }, { unique: true });
CustomerUserSchema.index({ restaurantId: 1, updatedAt: -1 });

export const CustomerUser = mongoose.model('CustomerUser', CustomerUserSchema);
