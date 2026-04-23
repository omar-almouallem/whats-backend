import mongoose from 'mongoose';

const CategorySchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    parentCategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    sortOrder: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['active', 'hidden', 'archived'],
      default: 'active',
      index: true,
    },
    imageAssetId: { type: String, default: null },
  },
  { timestamps: true },
);

CategorySchema.index({ restaurantId: 1, parentCategoryId: 1, sortOrder: 1 });
CategorySchema.index({ restaurantId: 1, status: 1, sortOrder: 1 });

export const Category = mongoose.model('Category', CategorySchema);
