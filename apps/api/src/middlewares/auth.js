import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getCache, setCache } from '../config/cache.js';
import { User } from '../models/index.js';
import { sendError } from '../utils/apiResponse.js';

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

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const cookies = parseCookieHeader(req.headers.cookie || '');
    const token = bearerToken || cookies.cms_access_token || '';
    if (!token) {
      return sendError(res, 'Authentication required', 401);
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const tokenVersion = Number(decoded.tv ?? 0);
    const cacheKey = `auth:user:${decoded.sub}`;
    const cachedUser = getCache(cacheKey);
    if (cachedUser) {
      if (Number(cachedUser.tokenVersion ?? 0) !== tokenVersion) {
        return sendError(res, 'Session has been revoked', 401);
      }
      req.user = cachedUser;
      return next();
    }

    const user = await User.findOne({ _id: decoded.sub, deletedAt: null })
      .populate('role')
      .lean();

    if (!user || !user.isActive || !user.role) {
      return sendError(res, 'Account is inactive or invalid', 401);
    }

    if (Number(user.tokenVersion ?? 0) !== tokenVersion) {
      return sendError(res, 'Session has been revoked', 401);
    }

    const rolePermissions = Array.isArray(user.role.permissions) ? user.role.permissions : [];
    const customPermissions = Array.isArray(user.customPermissions) ? user.customPermissions : [];
    const effectivePermissions = Array.from(new Set([...rolePermissions, ...customPermissions]));

    const resolvedUser = {
      id: String(user._id),
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl || '',
      tokenVersion: Number(user.tokenVersion ?? 0),
      role: {
        id: String(user.role._id),
        name: user.role.name,
        slug: user.role.slug,
      },
      permissions: effectivePermissions,
    };

    setCache(cacheKey, resolvedUser, 30);
    req.user = resolvedUser;

    return next();
  } catch {
    return sendError(res, 'Invalid or expired token', 401);
  }
}

export function requirePermission(...requiredPermissions) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required', 401);
    }
    if (req.user.role?.slug === 'super-admin') {
      return next();
    }
    const userPerms = req.user.permissions || [];
    const hasAll = requiredPermissions.every((p) => userPerms.includes(p));
    if (!hasAll) {
      return sendError(res, 'Forbidden: insufficient permissions', 403);
    }
    return next();
  };
}

export function requireAnyPermission(...allowedPermissions) {
  const flatPerms = allowedPermissions.flat();
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required', 401);
    }
    if (req.user.role?.slug === 'super-admin') {
      return next();
    }
    const userPerms = req.user.permissions || [];
    const hasOne = flatPerms.some((p) => userPerms.includes(p));
    if (!hasOne) {
      return sendError(res, 'Forbidden: insufficient permissions', 403);
    }
    return next();
  };
}
