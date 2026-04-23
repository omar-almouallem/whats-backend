import bcrypt from 'bcryptjs';
import { Restaurant } from '../models/Restaurant.js';
import { StaffUser } from '../models/StaffUser.js';
import { AppError } from '../utils/errors.js';
import { ROLES } from '../constants/roles.js';

const SALT_ROUNDS = 12;

export const adminService = {
  async listRestaurants() {
    return Restaurant.find({ deletedAt: null }).sort({ updatedAt: -1 }).lean();
  },

  async createRestaurantWithOwner(body) {
    const slugTaken = await Restaurant.findOne({ slug: body.slug }).lean();
    if (slugTaken) {
      throw new AppError('CONFLICT', 'Slug already taken', 409);
    }
    const email = body.ownerEmail.toLowerCase();
    const emailTaken = await StaffUser.findOne({ email }).lean();
    if (emailTaken) {
      throw new AppError('CONFLICT', 'Owner email already registered', 409);
    }
    const restaurant = await Restaurant.create({
      slug: body.slug,
      name: body.name,
      status: 'trial',
    });
    const passwordHash = await bcrypt.hash(body.ownerPassword, SALT_ROUNDS);
    const owner = await StaffUser.create({
      email,
      passwordHash,
      name: body.ownerName || 'Owner',
      restaurantId: restaurant._id,
      role: ROLES.OWNER,
    });
    return {
      restaurant: restaurant.toObject(),
      owner: {
        id: String(owner._id),
        email: owner.email,
        name: owner.name,
        restaurantId: String(restaurant._id),
      },
    };
  },
};
