import mongoose from 'mongoose';
import { Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/errors.js';

function notFound() {
  return new AppError('NOT_FOUND', 'Restaurant not found', 404);
}

export const restaurantService = {
  async create(data) {
    const doc = await Restaurant.create(data);
    return doc.toObject();
  },

  async getById(restaurantId) {
    if (!mongoose.isValidObjectId(restaurantId)) throw notFound();
    const doc = await Restaurant.findOne({
      _id: restaurantId,
      deletedAt: null,
    }).lean();
    if (!doc) throw notFound();
    return doc;
  },

  async update(restaurantId, patch) {
    if (!mongoose.isValidObjectId(restaurantId)) throw notFound();
    const doc = await Restaurant.findOneAndUpdate(
      { _id: restaurantId, deletedAt: null },
      { $set: patch },
      { new: true, runValidators: true },
    ).lean();
    if (!doc) throw notFound();
    return doc;
  },

  async softDelete(restaurantId) {
    if (!mongoose.isValidObjectId(restaurantId)) throw notFound();
    const doc = await Restaurant.findOneAndUpdate(
      { _id: restaurantId, deletedAt: null },
      { $set: { deletedAt: new Date(), status: 'churned' } },
      { new: true },
    ).lean();
    if (!doc) throw notFound();
    return doc;
  },

  async findByPhoneNumberId(phoneNumberId) {
    return Restaurant.findOne({
      'whatsapp.phoneNumberId': phoneNumberId,
      deletedAt: null,
    }).lean();
  },
};
