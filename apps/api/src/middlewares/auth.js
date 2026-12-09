import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { sendError } from '../utils/apiResponse.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return sendError(res, 'Authentication required', 401);
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findOne({ _id: decoded.sub, deletedAt: null })
      .populate('role')
      .lean();

    if (!user || !user.isActive || !user.role) {
      return sendError(res, 'Account is inactive or invalid', 401);
    }

    const rolePermissions = Array.isArray(user.role.permissions) ? user.role.permissions : [];
    const customPermissions = Array.isArray(user.customPermissions) ? user.customPermissions : [];
    const effectivePermissions = Array.from(new Set([...rolePermissions, ...customPermissions]));

    req.user = {
      id: String(user._id),
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl || '',
      role: {
        id: String(user.role._id),
        name: user.role.name,
        slug: user.role.slug,
      },
      permissions: effectivePermissions,
    };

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
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required', 401);
    }
    if (req.user.role?.slug === 'super-admin') {
      return next();
    }
    const userPerms = req.user.permissions || [];
    const hasOne = allowedPermissions.some((p) => userPerms.includes(p));
    if (!hasOne) {
      return sendError(res, 'Forbidden: insufficient permissions', 403);
    }
    return next();
  };
}
