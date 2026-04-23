import bcrypt from 'bcryptjs';
import { config } from '../config/index.js';
import { StaffUser } from '../models/StaffUser.js';
import { AppError } from '../utils/errors.js';
import { ROLES } from '../constants/roles.js';

const SALT_ROUNDS = 12;

export const setupController = {
  async createSuperAdmin(req, res, next) {
    try {
      if (!config.setupSecret || req.validated.body.secret !== config.setupSecret) {
        throw new AppError('FORBIDDEN', 'Invalid setup secret', 403);
      }
      const existing = await StaffUser.countDocuments({ role: ROLES.SUPER_ADMIN });
      if (existing > 0) {
        throw new AppError('CONFLICT', 'Super admin already exists', 409);
      }
      const email = req.validated.body.email.toLowerCase();
      const taken = await StaffUser.findOne({ email }).lean();
      if (taken) {
        throw new AppError('CONFLICT', 'Email already registered', 409);
      }
      const passwordHash = await bcrypt.hash(req.validated.body.password, SALT_ROUNDS);
      const staff = await StaffUser.create({
        email,
        passwordHash,
        name: req.validated.body.name || 'Super Admin',
        role: ROLES.SUPER_ADMIN,
      });
      res.status(201).json({
        id: String(staff._id),
        email: staff.email,
        role: staff.role,
      });
    } catch (e) {
      next(e);
    }
  },
};
