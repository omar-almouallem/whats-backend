import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { AppError } from '../utils/errors.js';

function notFound() {
  return new AppError('NOT_FOUND', 'Product not found', 404);
}

export const productService = {
  async create(restaurantId, data) {
    const cat = await Category.findOne({
      _id: data.categoryId,
      restaurantId,
    }).lean();
    if (!cat) {
      throw new AppError('VALIDATION_ERROR', 'Invalid category', 422);
    }
    const doc = await Product.create({
      ...data,
      restaurantId,
    });
    return doc.toObject();
  },

  async list(restaurantId, { categoryId, status, limit = 50 } = {}) {
    const q = { restaurantId };
    if (categoryId) q.categoryId = categoryId;
    if (status) q.status = status;
    return Product.find(q).sort({ sortOrder: 1, name: 1 }).limit(limit).lean();
  },

  async getById(restaurantId, productId) {
    if (!mongoose.isValidObjectId(productId)) throw notFound();
    const doc = await Product.findOne({
      _id: productId,
      restaurantId,
    }).lean();
    if (!doc) throw notFound();
    return doc;
  },

  async update(restaurantId, productId, patch) {
    if (!mongoose.isValidObjectId(productId)) throw notFound();
    if (patch.categoryId) {
      const cat = await Category.findOne({
        _id: patch.categoryId,
        restaurantId,
      }).lean();
      if (!cat) {
        throw new AppError('VALIDATION_ERROR', 'Invalid category', 422);
      }
    }
    const doc = await Product.findOneAndUpdate(
      { _id: productId, restaurantId },
      { $set: patch },
      { new: true, runValidators: true },
    ).lean();
    if (!doc) throw notFound();
    return doc;
  },

  async remove(restaurantId, productId) {
    if (!mongoose.isValidObjectId(productId)) throw notFound();
    const doc = await Product.findOneAndDelete({
      _id: productId,
      restaurantId,
    }).lean();
    if (!doc) throw notFound();
    return doc;
  },
};
