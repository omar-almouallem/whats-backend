import mongoose from 'mongoose';

const BranchSchema = new mongoose.Schema(
  {
    branchId: { type: String, required: true },
    name: { type: String, required: true },
    address: { type: String },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false },
);

const RestaurantSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ['active', 'suspended', 'trial', 'churned'],
      default: 'active',
      index: true,
    },
    timezone: { type: String, default: 'UTC' },
    currency: { type: String, default: 'USD' },
    locale: { type: String, default: 'en' },
    contact: {
      email: String,
      phoneE164: String,
      address: String,
    },
    whatsapp: {
      phoneNumberId: { type: String, sparse: true, unique: true },
      displayPhoneE164: String,
      businessAccountId: String,
    },
    settings: {
      taxInclusive: { type: Boolean, default: false },
      serviceFeeBps: { type: Number, default: 0 },
      minOrderAmountMinor: { type: Number, default: 0 },
      orderModes: {
        type: [String],
        enum: ['delivery', 'pickup', 'dinein'],
        default: ['pickup'],
      },
    },
    branches: { type: [BranchSchema], default: [] },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

RestaurantSchema.index({ status: 1, updatedAt: -1 });

export const Restaurant = mongoose.model('Restaurant', RestaurantSchema);
