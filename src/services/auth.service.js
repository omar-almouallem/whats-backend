import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { StaffUser } from '../models/StaffUser.js';
import { Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/errors.js';
import { sha256Hex } from '../utils/cryptoUtil.js';
import { ROLES } from '../constants/roles.js';

const SALT_ROUNDS = 12;

function signAccessToken(staff) {
  const payload = {
    sub: String(staff._id),
    role: staff.role,
    typ: 'access',
  };
  if (staff.role !== ROLES.SUPER_ADMIN && staff.restaurantId) {
    payload.restaurantId = String(staff.restaurantId);
  }
  return jwt.sign(payload, config.jwt.accessSecret, {
    algorithm: 'HS256',
    expiresIn: config.jwt.accessExpires,
  });
}

function signRefreshToken(staffId) {
  return jwt.sign(
    {
      sub: String(staffId),
      typ: 'refresh',
    },
    config.jwt.refreshSecret,
    { algorithm: 'HS256', expiresIn: config.jwt.refreshExpires },
  );
}

export const authService = {
  async register({ email, password, name, restaurantName, slug }) {
    if (!config.allowOpenRegistration) {
      throw new AppError('FORBIDDEN', 'Open registration disabled', 403);
    }
    const exists = await StaffUser.findOne({ email }).lean();
    if (exists) {
      throw new AppError('CONFLICT', 'Email already registered', 409);
    }
    const slugTaken = await Restaurant.findOne({ slug }).lean();
    if (slugTaken) {
      throw new AppError('CONFLICT', 'Slug already taken', 409);
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const restaurant = await Restaurant.create({
      slug,
      name: restaurantName,
      status: 'trial',
    });
    const staff = await StaffUser.create({
      email,
      passwordHash,
      name,
      restaurantId: restaurant._id,
      role: ROLES.OWNER,
    });
    const refreshToken = signRefreshToken(staff._id);
    const refreshTokenHash = sha256Hex(refreshToken);
    await StaffUser.updateOne({ _id: staff._id }, { refreshTokenHash });
    return {
      accessToken: signAccessToken(staff),
      refreshToken,
      staff: {
        id: String(staff._id),
        email: staff.email,
        name: staff.name,
        role: staff.role,
        restaurantId: String(restaurant._id),
      },
    };
  },

  async login({ email, password }) {
    const staff = await StaffUser.findOne({ email });
    if (!staff) {
      throw new AppError('UNAUTHORIZED', 'Invalid credentials', 401);
    }
    const ok = await bcrypt.compare(password, staff.passwordHash);
    if (!ok) {
      throw new AppError('UNAUTHORIZED', 'Invalid credentials', 401);
    }
    const refreshToken = signRefreshToken(staff._id);
    const refreshTokenHash = sha256Hex(refreshToken);
    await StaffUser.updateOne({ _id: staff._id }, { refreshTokenHash });
    return {
      accessToken: signAccessToken(staff),
      refreshToken,
      staff: {
        id: String(staff._id),
        email: staff.email,
        name: staff.name,
        role: staff.role,
        restaurantId: staff.restaurantId ? String(staff.restaurantId) : null,
      },
    };
  },

  async refresh({ refreshToken }) {
    let payload;
    try {
      payload = jwt.verify(refreshToken, config.jwt.refreshSecret, {
        algorithms: ['HS256'],
      });
    } catch {
      throw new AppError('UNAUTHORIZED', 'Invalid refresh token', 401);
    }
    if (payload.typ !== 'refresh') {
      throw new AppError('UNAUTHORIZED', 'Invalid token type', 401);
    }
    const staff = await StaffUser.findById(payload.sub);
    if (!staff?.refreshTokenHash) {
      throw new AppError('UNAUTHORIZED', 'Session revoked', 401);
    }
    const hash = sha256Hex(refreshToken);
    if (hash !== staff.refreshTokenHash) {
      throw new AppError('UNAUTHORIZED', 'Session revoked', 401);
    }
    const nextRefresh = signRefreshToken(staff._id);
    const nextHash = sha256Hex(nextRefresh);
    await StaffUser.updateOne({ _id: staff._id }, { refreshTokenHash: nextHash });
    return {
      accessToken: signAccessToken(staff),
      refreshToken: nextRefresh,
    };
  },

  async logout(staffId) {
    await StaffUser.updateOne({ _id: staffId }, { refreshTokenHash: null });
    return { ok: true };
  },
};
