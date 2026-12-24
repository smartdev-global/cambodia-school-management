import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { invalidateCacheByPrefix } from '../config/cache.js';
import { User } from '../models/index.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { STRONG_PASSWORD_REGEX } from '../utils/validators.js';
import { logAudit } from '../middlewares/audit.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10).optional(),
});

function parseCookieHeader(cookieHeader = '') {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function setAuthCookies(res, tokens) {
  const isProd = env.nodeEnv === 'production';
  const sessionMaxAgeMs = 30 * 60 * 1000;
  res.cookie('cms_access_token', tokens.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: sessionMaxAgeMs,
    path: '/',
  });
  res.cookie('cms_refresh_token', tokens.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: sessionMaxAgeMs,
    path: '/api/v1/auth',
  });
}

function clearAuthCookies(res) {
  const isProd = env.nodeEnv === 'production';
  res.clearCookie('cms_access_token', { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/' });
  res.clearCookie('cms_refresh_token', { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/api/v1/auth' });
}

function issueTokens(user) {
  const tv = Number(user.tokenVersion ?? 0);
  const accessToken = jwt.sign(
    { sub: String(user._id), email: user.email, tv },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
  const refreshToken = jwt.sign(
    { sub: String(user._id), type: 'refresh', tv },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
  return { accessToken, refreshToken };
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail, deletedAt: null })
      .select('+passwordHash')
      .populate('role');

    if (!user || !user.isActive || !user.role) {
      await logAudit({ ip: req.ip, headers: req.headers, user: { email: normalizedEmail } }, 'LOGIN_FAILED', 'auth', null, {
        reason: 'account_unavailable',
      });
      return sendError(res, 'Invalid email or password', 401);
    }

    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
      await logAudit({ ip: req.ip, headers: req.headers, user: { id: String(user._id), email: user.email } }, 'LOGIN_BLOCKED', 'auth', user._id, {
        reason: 'account_locked',
      });
      return sendError(res, 'Account temporarily locked due to repeated failed login attempts. Please try again later.', 423);
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      const nextAttempts = Number(user.failedLoginAttempts || 0) + 1;
      user.failedLoginAttempts = nextAttempts;
      if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        user.failedLoginAttempts = 0;
        await user.save();
        await logAudit({ ip: req.ip, headers: req.headers, user: { id: String(user._id), email: user.email } }, 'ACCOUNT_LOCKED', 'auth', user._id);
        return sendError(res, 'Account temporarily locked due to repeated failed login attempts. Please try again later.', 423);
      }
      await user.save();
      await logAudit({ ip: req.ip, headers: req.headers, user: { id: String(user._id), email: user.email } }, 'LOGIN_FAILED', 'auth', user._id, {
        attempts: nextAttempts,
      });
      return sendError(res, 'Invalid email or password', 401);
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const tokens = issueTokens(user);
    setAuthCookies(res, tokens);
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
        avatarUrl: user.avatarUrl || '',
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
    const cookies = parseCookieHeader(req.headers.cookie || '');
    const refreshToken = req.body?.refreshToken || cookies.cms_refresh_token || '';
    if (!refreshToken) {
      return sendError(res, 'Refresh token required', 401);
    }
    const decoded = jwt.verify(refreshToken, env.jwtRefreshSecret);
    if (decoded.type !== 'refresh') {
      return sendError(res, 'Invalid refresh token', 401);
    }
    const user = await User.findOne({ _id: decoded.sub, deletedAt: null, isActive: true }).populate('role');
    if (!user || !user.role) {
      return sendError(res, 'Invalid account', 401);
    }
    if (Number(user.tokenVersion ?? 0) !== Number(decoded.tv ?? 0)) {
      return sendError(res, 'Refresh token has been revoked', 401);
    }
    const tokens = issueTokens(user);
    setAuthCookies(res, tokens);
    return sendSuccess(res, tokens, 'Token refreshed');
  } catch {
    return sendError(res, 'Invalid or expired refresh token', 401);
  }
}

export async function logout(req, res, next) {
  try {
    if (req.user?.id) {
      await User.updateOne({ _id: req.user.id }, { $inc: { tokenVersion: 1 } });
      invalidateCacheByPrefix(`auth:user:${req.user.id}`);
      await logAudit(req, 'LOGOUT', 'auth', req.user.id);
    }
    clearAuthCookies(res);
    return sendSuccess(res, null, 'Logged out successfully');
  } catch (err) {
    return next(err);
  }
}

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  avatarUrl: z.string().max(500).optional().default(''),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6).max(128),
  newPassword: z
    .string()
    .regex(
      STRONG_PASSWORD_REGEX,
      'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
    ),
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
    invalidateCacheByPrefix(`auth:user:${req.user.id}`);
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

    const salt = await bcrypt.genSalt(12);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
    await user.save();
    invalidateCacheByPrefix(`auth:user:${user._id}`);
    clearAuthCookies(res);
    await logAudit(req, 'CHANGE_PASSWORD', 'auth', user._id);

    return sendSuccess(res, null, 'Password changed successfully');
  } catch (err) {
    return next(err);
  }
}
