import mongoose from 'mongoose';

const LineItemChoiceSchema = new mongoose.Schema(
  {
    choiceId: String,
    name: String,
    groupName: String,
    priceDeltaMinor: { type: Number, default: 0 },
  },
  { _id: false },
);

const LineItemSchema = new mongoose.Schema(
  {
    lineId: { type: String, required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    priceMinor: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    options: { type: [LineItemChoiceSchema], default: [] },
    subtotalMinor: { type: Number, required: true },
  },
  { _id: false },
);

const StatusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    at: { type: Date, default: Date.now },
    actor: { type: String, default: 'system' },
    reason: { type: String, default: null },
  },
  { _id: false },
);

const OrderSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    branchId: { type: String, default: null },
    orderNumber: { type: String, required: true },
    customerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomerUser',
      default: null,
    },
    channel: {
      type: String,
      enum: ['whatsapp', 'web', 'pos'],
      default: 'whatsapp',
    },
    whatsapp: {
      waId: String,
      conversationId: String,
      lastInboundMessageId: String,
    },
    status: {
      type: String,
      enum: [
        'draft',
        'pending_confirmation',
        'pending_payment',
        'confirmed',
        'preparing',
        'ready',
        'out_for_delivery',
        'completed',
        'cancelled',
        'rejected',
      ],
      default: 'pending_confirmation',
      index: true,
    },
    payment: {
      status: String,
      provider: String,
      intentId: String,
      amountMinor: Number,
      currency: String,
    },
    fulfillment: {
      type: {
        type: String,
        enum: ['delivery', 'pickup', 'dinein'],
        required: true,
      },
      address: String,
      scheduledFor: Date,
    },
    totals: {
      subtotalMinor: { type: Number, required: true },
      taxMinor: { type: Number, default: 0 },
      feeMinor: { type: Number, default: 0 },
      discountMinor: { type: Number, default: 0 },
      totalMinor: { type: Number, required: true },
      currency: { type: String, required: true },
    },
    lineItems: { type: [LineItemSchema], required: true, default: [] },
    notes: { type: String, default: '' },
    internalNotes: { type: String, default: '' },
    idempotencyKey: { type: String, default: null, sparse: true },
    statusHistory: { type: [StatusHistorySchema], default: [] },
    placedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

OrderSchema.index({ restaurantId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });
OrderSchema.index({ restaurantId: 1, orderNumber: 1 }, { unique: true });
OrderSchema.index({ restaurantId: 1, status: 1, createdAt: -1 });
OrderSchema.index({ restaurantId: 1, customerUserId: 1, createdAt: -1 });

export const Order = mongoose.model('Order', OrderSchema);
