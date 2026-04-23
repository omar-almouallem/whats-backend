import mongoose from 'mongoose';

const ProductMediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: false },
);

const ChoiceSchema = new mongoose.Schema(
  {
    choiceId: { type: String, required: true },
    name: { type: String, required: true },
    priceDeltaMinor: { type: Number, default: 0 },
  },
  { _id: false },
);

const OptionGroupSchema = new mongoose.Schema(
  {
    optionGroupId: { type: String, required: true },
    name: { type: String, required: true },
    minSelect: { type: Number, default: 0 },
    maxSelect: { type: Number, default: 1 },
    choices: { type: [ChoiceSchema], default: [] },
  },
  { _id: false },
);

const ProductSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    sku: { type: String, default: null },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    priceMinor: { type: Number, required: true },
    sortOrder: { type: Number, default: 0 },
    currency: { type: String, default: null },
    status: {
      type: String,
      enum: ['active', 'hidden', 'soldout', 'archived'],
      default: 'active',
      index: true,
    },
    tags: { type: [String], default: [] },
    media: { type: [ProductMediaSchema], default: [] },
    options: { type: [OptionGroupSchema], default: [] },
    availability: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

ProductSchema.index({ restaurantId: 1, categoryId: 1, status: 1, sortOrder: 1 });
ProductSchema.index({ restaurantId: 1, sku: 1 }, { unique: true, sparse: true });

export const Product = mongoose.model('Product', ProductSchema);
