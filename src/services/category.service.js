import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { AppError } from '../utils/errors.js';

function notFound() {
  return new AppError('NOT_FOUND', 'Category not found', 404);
}

export const categoryService = {
  async create(restaurantId, data) {
    const doc = await Category.create({
      ...data,
      restaurantId,
      parentCategoryId: data.parentCategoryId ?? null,
    });
    return doc.toObject();
  },

  async list(restaurantId, { status } = {}) {
    const q = { restaurantId };
    if (status !== undefined && status !== null && status !== '') {
      q.status = status;
    }
    return Category.find(q).sort({ sortOrder: 1, name: 1 }).lean();
  },

  async getById(restaurantId, categoryId) {
    if (!mongoose.isValidObjectId(categoryId)) throw notFound();
    const doc = await Category.findOne({
      _id: categoryId,
      restaurantId,
    }).lean();
    if (!doc) throw notFound();
    return doc;
  },

  async update(restaurantId, categoryId, patch) {
    if (!mongoose.isValidObjectId(categoryId)) throw notFound();
    const doc = await Category.findOneAndUpdate(
      { _id: categoryId, restaurantId },
      { $set: patch },
      { new: true, runValidators: true },
    ).lean();
    if (!doc) throw notFound();
    return doc;
  },

  async remove(restaurantId, categoryId) {
    if (!mongoose.isValidObjectId(categoryId)) throw notFound();
    const doc = await Category.findOneAndDelete({
      _id: categoryId,
      restaurantId,
    }).lean();
    if (!doc) throw notFound();
    return doc;
  },
};
