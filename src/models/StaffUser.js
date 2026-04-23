import mongoose from 'mongoose';

const StaffUserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, default: '' },
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null,
      index: true,
    },
    role: {
      type: String,
      enum: ['super_admin', 'owner', 'manager', 'staff'],
      required: true,
      index: true,
    },
    refreshTokenHash: { type: String, default: null },
  },
  { timestamps: true, collection: 'staff_users' },
);

StaffUserSchema.index({ restaurantId: 1, email: 1 });

StaffUserSchema.pre('validate', function (next) {
  if (this.role !== 'super_admin' && !this.restaurantId) {
    return next(new Error('restaurantId is required for this role'));
  }
  if (this.role === 'super_admin') {
    this.restaurantId = undefined;
  }
  next();
});

export const StaffUser = mongoose.model('StaffUser', StaffUserSchema);
