import bcrypt from 'bcryptjs';
import { PERMISSIONS } from '../config/permissions.js';
import { Role, User, TeacherStaff, Student, AuditLog } from '../models/index.js';
import { createCrudHandlers } from '../utils/crudFactory.js';
import { sendSuccess, sendPaginated, sendError } from '../utils/apiResponse.js';
import { makeSlug, parsePagination } from '../utils/pagination.js';
import { invalidateCacheByPrefix } from '../config/cache.js';
import { logAudit } from '../middlewares/audit.js';
import { isValidEmail, isValidPhone } from '../utils/validators.js';

function badRequest(msg) {
  const err = new Error(msg);
  err.statusCode = 400;
  return err;
}

export function listAllPermissions(_req, res) {
  return sendSuccess(res, PERMISSIONS);
}

export const roleCrud = createCrudHandlers({
  Model: Role,
  resourceName: 'role',
  searchFields: ['name', 'slug'],
  beforeCreate: async (payload) => {
    if (!payload.slug) payload.slug = makeSlug(payload.name);
    return payload;
  },
});

export async function updateRoleSafe(req, res, next) {
  try {
    const role = await Role.findOne({ _id: req.params.id, deletedAt: null });
    if (!role) return sendError(res, 'Role not found', 404);
    const isSuperAdmin =
      role.slug === 'superadmin' || String(role.name || '').toLowerCase().replace(/\s+/g, '') === 'superadmin';
    if (isSuperAdmin) {
      return sendError(res, 'SuperAdmin role has full permissions and cannot be edited', 403);
    }
    if (req.body.name !== undefined) role.name = req.body.name;
    if (req.body.description !== undefined) role.description = req.body.description;
    if (Array.isArray(req.body.permissions)) role.permissions = req.body.permissions;
    await role.save();
    await logAudit(req, 'UPDATE', 'role', role._id);
    return sendSuccess(res, role, 'Role updated');
  } catch (err) {
    return next(err);
  }
}

export async function deleteRoleSafe(req, res, next) {
  try {
    const role = await Role.findOne({ _id: req.params.id, deletedAt: null });
    if (!role) return sendError(res, 'Role not found', 404);
    if (role.isSystem) return sendError(res, 'System roles cannot be deleted', 400);
    role.deletedAt = new Date();
    await role.save();
    await logAudit(req, 'DELETE', 'role', role._id);
    return sendSuccess(res, null, 'Role deleted');
  } catch (err) {
    return next(err);
  }
}

export const userCrud = createCrudHandlers({
  Model: User,
  resourceName: 'user',
  searchFields: ['fullName', 'email'],
  populate: 'role',
  beforeCreate: async (payload) => {
    if (!isValidEmail(payload.email || '')) throw badRequest('Please enter a valid email address');
    const rawPassword = payload.password || 'School@123';
    const salt = await bcrypt.genSalt(10);
    payload.passwordHash = await bcrypt.hash(rawPassword, salt);
    delete payload.password;
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.email !== undefined && !isValidEmail(payload.email)) {
      throw badRequest('Please enter a valid email address');
    }
    if (payload.password) {
      const salt = await bcrypt.genSalt(10);
      payload.passwordHash = await bcrypt.hash(payload.password, salt);
      delete payload.password;
    }
    return payload;
  },
});

export const teacherCrud = createCrudHandlers({
  Model: TeacherStaff,
  resourceName: 'teacher',
  searchFields: ['staffCode', 'fullName.en', 'fullName.km', 'department'],
  defaultSort: { displayOrder: 1, createdAt: -1 },
  beforeCreate: async (payload) => {
    if (payload.email && !isValidEmail(payload.email)) throw badRequest('Please enter a valid teacher email address');
    if (payload.phone && !isValidPhone(payload.phone)) throw badRequest('Please enter a valid teacher phone number');
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.email && !isValidEmail(payload.email)) throw badRequest('Please enter a valid teacher email address');
    if (payload.phone && !isValidPhone(payload.phone)) throw badRequest('Please enter a valid teacher phone number');
    return payload;
  },
});

export async function toggleTeacherPublicApproval(req, res, next) {
  try {
    const teacher = await TeacherStaff.findOne({ _id: req.params.id, deletedAt: null });
    if (!teacher) return sendError(res, 'Teacher/Staff not found', 404);
    teacher.isPublicApproved = Boolean(req.body.isPublicApproved);
    teacher.updatedBy = req.user?.id || null;
    await teacher.save();
    invalidateCacheByPrefix('public:');
    await logAudit(req, 'PUBLIC_APPROVAL', 'teacher', teacher._id, {
      isPublicApproved: teacher.isPublicApproved,
    });
    return sendSuccess(res, teacher, 'Teacher public visibility updated');
  } catch (err) {
    return next(err);
  }
}

export const studentCrud = createCrudHandlers({
  Model: Student,
  resourceName: 'student',
  searchFields: ['studentCode', 'fullNameEn', 'fullNameKm', 'gradeLevel', 'classroom', 'guardianPhone'],
  beforeCreate: async (payload) => {
    if (!isValidPhone(payload.guardianPhone || '')) throw badRequest('Please enter a valid guardian phone number');
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.guardianPhone !== undefined && !isValidPhone(payload.guardianPhone)) {
      throw badRequest('Please enter a valid guardian phone number');
    }
    return payload;
  },
});

export async function listAuditLogs(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const [items, total] = await Promise.all([
      AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AuditLog.countDocuments(),
    ]);
    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}
