import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { logAudit } from '../middlewares/audit.js';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

function issueTokens(user) {
  const accessToken = jwt.sign(
    { sub: String(user._id), email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
  const refreshToken = jwt.sign(
    { sub: String(user._id), type: 'refresh' },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
  return { accessToken, refreshToken };
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase(), deletedAt: null })
      .select('+passwordHash')
      .populate('role');

    if (!user || !user.isActive || !user.role) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return sendError(res, 'Invalid email or password', 401);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const tokens = issueTokens(user);
    const permissions = Array.from(
      new Set([...(user.role.permissions || []), ...(user.customPermissions || [])])
    );

    req.user = { id: String(user._id), email: user.email };
    await logAudit(req, 'LOGIN', 'auth', user._id);

    return sendSuccess(res, {
      ...tokens,
      user: {
        id: String(user._id),
        fullName: user.fullName,
        email: user.email,
        role: {
          id: String(user.role._id),
          name: user.role.name,
          slug: user.role.slug,
        },
        permissions,
      },
    }, 'Login successful');
  } catch (err) {
    return next(err);
  }
}

export async function refresh(req, res) {
  try {
    const { refreshToken } = req.body;
    const decoded = jwt.verify(refreshToken, env.jwtRefreshSecret);
    if (decoded.type !== 'refresh') {
      return sendError(res, 'Invalid refresh token', 401);
    }
    const user = await User.findOne({ _id: decoded.sub, deletedAt: null, isActive: true }).populate('role');
    if (!user || !user.role) {
      return sendError(res, 'Invalid account', 401);
    }
    const tokens = issueTokens(user);
    return sendSuccess(res, tokens, 'Token refreshed');
  } catch {
    return sendError(res, 'Invalid or expired refresh token', 401);
  }
}

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  avatarUrl: z.string().max(500).optional().default(''),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z.string().min(6),
});

export async function me(req, res) {
  return sendSuccess(res, { user: req.user }, 'Current user');
}

export async function updateProfile(req, res, next) {
  try {
    const { fullName, email, avatarUrl } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    const conflict = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user.id },
      deletedAt: null,
    }).lean();
    if (conflict) {
      return sendError(res, 'Email is already in use by another account', 409);
    }

    const user = await User.findOneAndUpdate(
      { _id: req.user.id, deletedAt: null },
      { fullName: fullName.trim(), email: normalizedEmail, avatarUrl: avatarUrl || '' },
      { new: true }
    ).populate('role');

    if (!user) return sendError(res, 'User not found', 404);
    await logAudit(req, 'UPDATE_PROFILE', 'auth', user._id);

    const permissions = Array.from(
      new Set([...(user.role?.permissions || []), ...(user.customPermissions || [])])
    );

    return sendSuccess(
      res,
      {
        user: {
          id: String(user._id),
          fullName: user.fullName,
          email: user.email,
          avatarUrl: user.avatarUrl || '',
          role: {
            id: String(user.role._id),
            name: user.role.name,
            slug: user.role.slug,
          },
          permissions,
        },
      },
      'Profile updated successfully'
    );
  } catch (err) {
    return next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findOne({ _id: req.user.id, deletedAt: null }).select('+passwordHash');
    if (!user) return sendError(res, 'User not found', 404);

    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) {
      return sendError(res, 'Current password is incorrect', 400);
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();
    await logAudit(req, 'CHANGE_PASSWORD', 'auth', user._id);

    return sendSuccess(res, null, 'Password changed successfully');
  } catch (err) {
    return next(err);
  }
}
