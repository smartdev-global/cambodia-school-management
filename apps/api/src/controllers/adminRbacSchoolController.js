import bcrypt from 'bcryptjs';
import { PERMISSIONS } from '../config/permissions.js';
import {
  Role,
  User,
  TeacherStaff,
  Student,
  AuditLog,
  StudentAttendance,
  StudentScore,
  TuitionInvoice,
  Certificate,
  LeaveRequest,
} from '../models/index.js';
import { createCrudHandlers } from '../utils/crudFactory.js';
import { sendSuccess, sendPaginated, sendError } from '../utils/apiResponse.js';
import { makeSlug, parsePagination } from '../utils/pagination.js';
import { invalidateCacheByPrefix } from '../config/cache.js';
import { logAudit } from '../middlewares/audit.js';
import { isValidEmail, isValidPhone, isStrongPassword, escapeRegex } from '../utils/validators.js';
import { syncStudentAcademicStrings } from './adminAcademicsController.js';

function badRequest(msg) {
  const err = new Error(msg);
  err.statusCode = 400;
  return err;
}

export function listAllPermissions(_req, res) {
  return sendSuccess(res, PERMISSIONS);
}

const VALID_PERMISSION_SET = new Set(PERMISSIONS);

function sanitizePermissions(perms) {
  if (!Array.isArray(perms)) return [];
  return Array.from(new Set(perms.filter((p) => typeof p === 'string' && VALID_PERMISSION_SET.has(p))));
}

function isSuperAdminRoleDoc(role) {
  if (!role) return false;
  const normalizedName = String(role.name || '').toLowerCase().replace(/\s+/g, '');
  return role.slug === 'super-admin' || role.slug === 'superadmin' || normalizedName === 'superadmin';
}

export const roleCrud = createCrudHandlers({
  Model: Role,
  resourceName: 'role',
  searchFields: ['name', 'slug'],
  beforeCreate: async (payload) => {
    if (!payload.slug) payload.slug = makeSlug(payload.name);
    if (isSuperAdminRoleDoc(payload)) {
      const err = new Error('Cannot create a duplicate SuperAdmin role');
      err.statusCode = 403;
      throw err;
    }
    if (Array.isArray(payload.permissions)) {
      payload.permissions = sanitizePermissions(payload.permissions);
    }
    return payload;
  },
});

export async function updateRoleSafe(req, res, next) {
  try {
    const role = await Role.findOne({ _id: req.params.id, deletedAt: null });
    if (!role) return sendError(res, 'Role not found', 404);
    if (isSuperAdminRoleDoc(role)) {
      return sendError(res, 'SuperAdmin role has full permissions and cannot be edited', 403);
    }
    if (req.body.name !== undefined) role.name = req.body.name;
    if (req.body.description !== undefined) role.description = req.body.description;
    if (Array.isArray(req.body.permissions)) role.permissions = sanitizePermissions(req.body.permissions);
    await role.save();
    invalidateCacheByPrefix('auth:');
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
    invalidateCacheByPrefix('auth:');
    logAudit(req, 'DELETE', 'role', role._id);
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
  beforeCreate: async (payload, req) => {
    if (!isValidEmail(payload.email || '')) throw badRequest('Please enter a valid email address');
    if (payload.role && req?.user?.role?.slug !== 'super-admin') {
      const targetRole = await Role.findById(payload.role).select('name slug').lean();
      if (isSuperAdminRoleDoc(targetRole)) {
        const err = new Error('Only SuperAdmin can assign the SuperAdmin role');
        err.statusCode = 403;
        throw err;
      }
    }
    const rawPassword = String(payload.password || '');
    if (!isStrongPassword(rawPassword)) {
      throw badRequest(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
      );
    }
    const salt = await bcrypt.genSalt(12);
    payload.passwordHash = await bcrypt.hash(rawPassword, salt);
    delete payload.password;
    return payload;
  },
  beforeUpdate: async (payload, existing, req) => {
    if (payload.email !== undefined && !isValidEmail(payload.email)) {
      throw badRequest('Please enter a valid email address');
    }
    if (req?.user?.role?.slug !== 'super-admin') {
      if (existing?.role) {
        const currentRole = await Role.findById(existing.role).select('name slug').lean();
        if (isSuperAdminRoleDoc(currentRole)) {
          const err = new Error('Only SuperAdmin can modify a SuperAdmin account');
          err.statusCode = 403;
          throw err;
        }
      }
      if (payload.role) {
        const targetRole = await Role.findById(payload.role).select('name slug').lean();
        if (isSuperAdminRoleDoc(targetRole)) {
          const err = new Error('Only SuperAdmin can assign the SuperAdmin role');
          err.statusCode = 403;
          throw err;
        }
      }
    }
    let bumpToken = false;
    if (payload.password) {
      if (!isStrongPassword(payload.password)) {
        throw badRequest(
          'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
        );
      }
      const salt = await bcrypt.genSalt(12);
      payload.passwordHash = await bcrypt.hash(payload.password, salt);
      delete payload.password;
      bumpToken = true;
    }
    if (payload.isActive === false || payload.role !== undefined) {
      bumpToken = true;
    }
    if (bumpToken) {
      payload.tokenVersion = Number(existing?.tokenVersion || 0) + 1;
    }
    return payload;
  },
  beforeRemove: async (existing, req) => {
    if (req?.user?.role?.slug !== 'super-admin' && existing?.role) {
      const currentRole = await Role.findById(existing.role).select('name slug').lean();
      if (isSuperAdminRoleDoc(currentRole)) {
        const err = new Error('Only SuperAdmin can delete a SuperAdmin account');
        err.statusCode = 403;
        throw err;
      }
    }
  },
});

export const teacherCrud = createCrudHandlers({
  Model: TeacherStaff,
  resourceName: 'teacher',
  searchFields: ['staffCode', 'fullName.en', 'fullName.km', 'department'],
  defaultSort: { displayOrder: 1, createdAt: -1 },
  populate: [
    { path: 'branchId', match: { deletedAt: null }, select: 'code name isMain' },
  ],
  beforeCreate: async (payload) => {
    if (payload.email && !isValidEmail(payload.email)) throw badRequest('Please enter a valid teacher email address');
    if (payload.phone && !isValidPhone(payload.phone)) throw badRequest('Please enter a valid teacher phone number');
    if (!payload.branchId) payload.branchId = null;
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.email && !isValidEmail(payload.email)) throw badRequest('Please enter a valid teacher email address');
    if (payload.phone && !isValidPhone(payload.phone)) throw badRequest('Please enter a valid teacher phone number');
    if (payload.branchId === '') payload.branchId = null;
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
  populate: [
    { path: 'branchId', match: { deletedAt: null }, select: 'code name isMain' },
    { path: 'academicYearId', match: { deletedAt: null }, select: 'code name isCurrent status' },
    { path: 'gradeId', match: { deletedAt: null }, select: 'code name stage defaultTuitionFeeUsd' },
    { path: 'shiftId', match: { deletedAt: null }, select: 'code name startTime endTime' },
    { path: 'classroomId', match: { deletedAt: null }, select: 'code name roomNumber building capacity' },
    { path: 'subjectIds', match: { deletedAt: null }, select: 'code name type hoursPerWeek totalSessions monthlyFeeUsd courseFeeUsd semesterFeeUsd registrationFeeUsd' },
  ],
  beforeCreate: async (payload) => {
    if (!isValidPhone(payload.guardianPhone || '')) throw badRequest('Please enter a valid guardian phone number');
    return syncStudentAcademicStrings(payload);
  },
  beforeUpdate: async (payload) => {
    if (payload.guardianPhone !== undefined && !isValidPhone(payload.guardianPhone)) {
      throw badRequest('Please enter a valid guardian phone number');
    }
    return syncStudentAcademicStrings(payload);
  },
});

export async function listAuditLogs(req, res, next) {
  try {
    const { page, limit, skip, search } = parsePagination(req.query);
    const filter = {};
    if (typeof req.query.action === 'string' && req.query.action.trim()) {
      filter.action = req.query.action.trim();
    }
    if (typeof req.query.resource === 'string' && req.query.resource.trim()) {
      filter.resource = req.query.resource.trim();
    }
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ userEmail: regex }, { action: regex }, { resource: regex }, { ip: regex }];
    }
    const [items, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AuditLog.countDocuments(filter),
    ]);
    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getStudentOverview(req, res, next) {
  try {
    const student = await Student.findOne({ _id: req.params.id, deletedAt: null })
      .populate('branchId', 'code name phone')
      .populate('academicYearId', 'code name')
      .populate('gradeId', 'code name')
      .populate('shiftId', 'code name startTime endTime')
      .populate('classroomId', 'code name roomNumber')
      .populate('subjectIds', 'code name totalSessions')
      .lean();

    if (!student) return sendError(res, 'Student not found', 404);

    const [attendanceRecords, allAttendance, scores, invoices, certificates, leaves] = await Promise.all([
      StudentAttendance.find({ studentId: student._id, deletedAt: null })
        .populate('subjectId', 'code name')
        .sort({ date: -1, createdAt: -1 })
        .limit(15)
        .lean(),
      StudentAttendance.find({ studentId: student._id, deletedAt: null }).select('status').lean(),
      StudentScore.find({ studentId: student._id, deletedAt: null })
        .populate('subjectId', 'code name')
        .sort({ createdAt: -1 })
        .limit(25)
        .lean(),
      TuitionInvoice.find({ studentId: student._id, deletedAt: null })
        .sort({ dueDate: -1, createdAt: -1 })
        .limit(20)
        .lean(),
      Certificate.find({ studentId: student._id, deletedAt: null })
        .populate('subjectId', 'code name')
        .sort({ issueDate: -1, createdAt: -1 })
        .limit(15)
        .lean(),
      LeaveRequest.find({ personType: 'student', studentId: student._id, deletedAt: null })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
    ]);

    const attSummary = { total: allAttendance.length, present: 0, late: 0, absent: 0, excused: 0 };
    for (const a of allAttendance) {
      if (attSummary[a.status] !== undefined) attSummary[a.status] += 1;
    }
    attSummary.rate =
      attSummary.total > 0 ? Math.round(((attSummary.present + attSummary.late) / attSummary.total) * 100) : 100;

    const invoiceTotals = invoices.reduce(
      (acc, inv) => {
        const total = Number(inv.totalUsd ?? inv.totalAmountUsd ?? 0);
        const paid = Number(inv.paidUsd ?? inv.paidAmountUsd ?? 0);
        const balance = Number(inv.balanceUsd ?? Math.max(0, total - paid));
        acc.totalUsd += total;
        acc.paidUsd += paid;
        acc.balanceUsd += balance;
        return acc;
      },
      { totalUsd: 0, paidUsd: 0, balanceUsd: 0 }
    );

    return sendSuccess(res, {
      student,
      attendance: { summary: attSummary, records: attendanceRecords },
      scores,
      invoices: { totals: invoiceTotals, items: invoices },
      certificates,
      leaves,
    });
  } catch (err) {
    return next(err);
  }
}
