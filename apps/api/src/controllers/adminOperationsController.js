import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  SchoolBranch,
  StudentAttendance,
  Certificate,
  CertificateTemplate,
  Promotion,
  Student,
  Classroom,
  Subject,
} from '../models/index.js';
import { createCrudHandlers } from '../utils/crudFactory.js';
import { sendSuccess, sendPaginated, sendError } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/pagination.js';
import { invalidateCacheByPrefix } from '../config/cache.js';
import { logAudit } from '../middlewares/audit.js';
import { escapeRegex } from '../utils/validators.js';

function badRequest(msg) {
  const err = new Error(msg);
  err.statusCode = 400;
  return err;
}

function isValidObjectId(id) {
  return Boolean(id) && mongoose.Types.ObjectId.isValid(String(id));
}

function normalizeId(val) {
  if (!val) return null;
  if (typeof val === 'object' && val._id) return String(val._id);
  const str = String(val).trim();
  return str || null;
}

function generateShortCode(prefix, len = 6) {
  const rand = crypto.randomBytes(len).toString('hex').toUpperCase().slice(0, len);
  return `${prefix}-${rand}`;
}

/* ===========================
 * SCHOOL BRANCHES
 * =========================== */
const baseBranchCrud = createCrudHandlers({
  Model: SchoolBranch,
  resourceName: 'schoolBranch',
  searchFields: ['code', 'name.en', 'name.km', 'phone', 'email'],
  defaultSort: { isMain: -1, code: 1 },
  populate: [{ path: 'managerId', match: { deletedAt: null }, select: 'staffCode fullName position' }],
  beforeCreate: async (payload) => {
    if (!payload.code?.trim()) throw badRequest('Branch code is required');
    payload.code = payload.code.trim().toUpperCase();
    if (!payload.managerId) payload.managerId = null;
    if (payload.isMain) {
      await SchoolBranch.updateMany({ deletedAt: null }, { $set: { isMain: false } });
    }
    return payload;
  },
  beforeUpdate: async (payload, existing) => {
    if (payload.code !== undefined) {
      if (!String(payload.code).trim()) throw badRequest('Branch code is required');
      payload.code = String(payload.code).trim().toUpperCase();
    }
    if (payload.managerId === '') payload.managerId = null;
    if (payload.isMain) {
      await SchoolBranch.updateMany({ _id: { $ne: existing._id }, deletedAt: null }, { $set: { isMain: false } });
    }
    return payload;
  },
});

export const branchCrud = {
  ...baseBranchCrud,
  list: async (req, res, next) => {
    try {
      const { page, limit, skip, search } = parsePagination(req.query);
      const filter = { deletedAt: null };
      if (req.query.isActive === 'true' || req.query.isActive === 'false') {
        filter.isActive = req.query.isActive === 'true';
      }
      if (req.query.layoutStyle) {
        filter.layoutStyle = String(req.query.layoutStyle).trim();
      }
      if (search) {
        const regex = new RegExp(escapeRegex(search), 'i');
        filter.$or = ['code', 'name.en', 'name.km', 'phone', 'email'].map((f) => ({ [f]: regex }));
      }

      const [items, total, studentCounts, roomCounts] = await Promise.all([
        SchoolBranch.find(filter)
          .sort({ isMain: -1, code: 1 })
          .skip(skip)
          .limit(limit)
          .populate({ path: 'managerId', match: { deletedAt: null }, select: 'staffCode fullName position' })
          .lean(),
        SchoolBranch.countDocuments(filter),
        Student.aggregate([
          { $match: { deletedAt: null, branchId: { $ne: null } } },
          { $group: { _id: '$branchId', count: { $sum: 1 } } },
        ]),
        Classroom.aggregate([
          { $match: { deletedAt: null, branchId: { $ne: null } } },
          { $group: { _id: '$branchId', count: { $sum: 1 } } },
        ]),
      ]);

      const stMap = new Map(studentCounts.map((r) => [String(r._id), r.count]));
      const rmMap = new Map(roomCounts.map((r) => [String(r._id), r.count]));
      const enriched = items.map((b) => ({
        ...b,
        studentCount: stMap.get(String(b._id)) || 0,
        classroomCount: rmMap.get(String(b._id)) || 0,
      }));
      return sendPaginated(res, enriched, total, page, limit);
    } catch (err) {
      return next(err);
    }
  },
};

export async function setMainBranch(req, res, next) {
  try {
    const branch = await SchoolBranch.findOne({ _id: req.params.id, deletedAt: null });
    if (!branch) return sendError(res, 'School branch not found', 404);
    await SchoolBranch.updateMany({ deletedAt: null }, { $set: { isMain: false } });
    branch.isMain = true;
    branch.isActive = true;
    branch.updatedBy = req.user?.id || null;
    await branch.save();
    invalidateCacheByPrefix('admin:');
    await logAudit(req, 'SET_MAIN', 'schoolBranch', branch._id, { code: branch.code });
    return sendSuccess(res, branch, `${branch.name?.en || branch.code} is now the main branch`);
  } catch (err) {
    return next(err);
  }
}

/* ===========================
 * STUDENT ATTENDANCE
 * =========================== */
export async function getAttendanceSheet(req, res, next) {
  try {
    const date = String(req.query.date || new Date().toISOString().slice(0, 10)).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return sendError(res, 'Invalid date format (expected YYYY-MM-DD)', 400);
    }

    const classroomId = normalizeId(req.query.classroomId);
    const branchId = normalizeId(req.query.branchId);
    const subjectId = normalizeId(req.query.subjectId);
    const teacherId = normalizeId(req.query.teacherId);

    const studentFilter = { deletedAt: null, enrollmentStatus: 'active' };
    if (classroomId && isValidObjectId(classroomId)) studentFilter.classroomId = classroomId;
    if (branchId && isValidObjectId(branchId)) studentFilter.branchId = branchId;

    if (teacherId && isValidObjectId(teacherId)) {
      const tObjId = new mongoose.Types.ObjectId(teacherId);
      const [tRooms, tSubjects] = await Promise.all([
        Classroom.find({ deletedAt: null, homeroomTeacherId: tObjId }).select('_id').lean(),
        Subject.find({ deletedAt: null, defaultTeacherId: tObjId }).select('_id gradeIds').lean(),
      ]);
      const roomIds = tRooms.map((r) => r._id);
      const subjIds = tSubjects.map((sb) => sb._id);
      const gradeIds = tSubjects.flatMap((sb) => sb.gradeIds || []);
      const orClauses = [];
      if (roomIds.length > 0) orClauses.push({ classroomId: { $in: roomIds } });
      if (subjIds.length > 0) orClauses.push({ subjectIds: { $in: subjIds } });
      if (gradeIds.length > 0) orClauses.push({ gradeId: { $in: gradeIds } });
      if (orClauses.length > 0) {
        studentFilter.$or = orClauses;
      } else {
        return sendSuccess(res, {
          date,
          summary: { total: 0, present: 0, absent: 0, late: 0, excused: 0 },
          rows: [],
        });
      }
    }

    const students = await Student.find(studentFilter)
      .select('studentCode fullNameEn fullNameKm gender photoUrl gradeLevel classroom gradeId classroomId shiftId branchId academicYearId subjectIds')
      .populate({ path: 'gradeId', match: { deletedAt: null }, select: 'code name' })
      .populate({ path: 'classroomId', match: { deletedAt: null }, select: 'code name' })
      .populate({ path: 'subjectIds', match: { deletedAt: null }, select: 'code name totalSessions' })
      .sort({ fullNameEn: 1 })
      .lean();

    const studentIds = students.map((s) => s._id);
    const subjObjId = subjectId && isValidObjectId(subjectId) ? new mongoose.Types.ObjectId(subjectId) : null;
    const recordFilter = {
      deletedAt: null,
      date,
      studentId: { $in: studentIds },
      classroomId: classroomId && isValidObjectId(classroomId) ? classroomId : null,
      subjectId: subjObjId || null,
    };

    const usedMatch = {
      deletedAt: null,
      studentId: { $in: studentIds },
      ...(subjObjId ? { subjectId: subjObjId } : {}),
    };

    const [records, selectedSubject, allActiveSubjects, usedAgg] = await Promise.all([
      StudentAttendance.find(recordFilter).lean(),
      subjObjId ? Subject.findOne({ _id: subjObjId, deletedAt: null }).select('code name totalSessions').lean() : null,
      !subjObjId ? Subject.find({ deletedAt: null, isActive: true, totalSessions: { $gt: 0 } }).select('code name totalSessions gradeIds').lean() : [],
      StudentAttendance.aggregate([
        { $match: usedMatch },
        {
          $group: {
            _id: '$studentId',
            usedSessions: { $sum: 1 },
          },
        },
      ]),
    ]);

    const recordMap = new Map(records.map((r) => [String(r.studentId), r]));
    const usedMap = new Map(usedAgg.map((u) => [String(u._id), u.usedSessions]));

    const rows = students.map((s) => {
      const rec = recordMap.get(String(s._id));
      let totalSessions = 0;
      if (selectedSubject) {
        totalSessions = Number(selectedSubject.totalSessions || 0);
      } else {
        const assignedTotal = (s.subjectIds || []).reduce((sum, sb) => sum + Number(sb?.totalSessions || 0), 0);
        if (assignedTotal > 0) {
          totalSessions = assignedTotal;
        } else if (s.gradeId?._id || s.gradeId) {
          const gId = String(s.gradeId?._id || s.gradeId);
          totalSessions = allActiveSubjects
            .filter((sb) => (sb.gradeIds || []).some((gid) => String(gid) === gId))
            .reduce((sum, sb) => sum + Number(sb.totalSessions || 0), 0);
        }
      }
      const usedSessions = Number(usedMap.get(String(s._id)) || 0);
      const remainingSessions = totalSessions > 0 ? Math.max(0, totalSessions - usedSessions) : null;

      return {
        student: s,
        attendanceId: rec?._id || null,
        status: rec?.status || 'present',
        savedStatus: rec?.status || null,
        note: rec?.note || '',
        isSaved: Boolean(rec),
        totalSessions,
        usedSessions,
        remainingSessions,
      };
    });

    const summary = {
      total: rows.length,
      present: rows.filter((r) => r.status === 'present').length,
      absent: rows.filter((r) => r.status === 'absent').length,
      late: rows.filter((r) => r.status === 'late').length,
      excused: rows.filter((r) => r.status === 'excused').length,
    };

    return sendSuccess(res, { date, summary, rows });
  } catch (err) {
    return next(err);
  }
}

export async function saveBulkAttendance(req, res, next) {
  try {
    const {
      date,
      classroomId = null,
      branchId = null,
      subjectId = null,
      academicYearId = null,
      shiftId = null,
      records = [],
    } = req.body || {};

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
      return sendError(res, 'Valid date (YYYY-MM-DD) is required', 400);
    }
    if (!Array.isArray(records) || records.length === 0) {
      return sendError(res, 'No attendance records provided', 400);
    }

    const roomObjId = classroomId && isValidObjectId(classroomId) ? new mongoose.Types.ObjectId(classroomId) : null;
    const subjObjId = subjectId && isValidObjectId(subjectId) ? new mongoose.Types.ObjectId(subjectId) : null;
    const branchObjId = branchId && isValidObjectId(branchId) ? new mongoose.Types.ObjectId(branchId) : null;
    const yearObjId = academicYearId && isValidObjectId(academicYearId) ? new mongoose.Types.ObjectId(academicYearId) : null;
    const shiftObjId = shiftId && isValidObjectId(shiftId) ? new mongoose.Types.ObjectId(shiftId) : null;

    const validStatuses = new Set(['present', 'absent', 'late', 'excused']);
    const ops = [];

    for (const r of records) {
      const sId = normalizeId(r.studentId);
      if (!sId || !isValidObjectId(sId)) continue;
      const status = validStatuses.has(r.status) ? r.status : 'present';
      ops.push({
        updateOne: {
          filter: {
            studentId: new mongoose.Types.ObjectId(sId),
            date: String(date),
            classroomId: roomObjId,
            subjectId: subjObjId,
          },
          update: {
            $set: {
              status,
              note: String(r.note || '').trim(),
              branchId: branchObjId,
              academicYearId: yearObjId,
              shiftId: shiftObjId,
              markedBy: req.user?.id || null,
              updatedBy: req.user?.id || null,
              deletedAt: null,
            },
            $setOnInsert: {
              createdBy: req.user?.id || null,
            },
          },
          upsert: true,
        },
      });
    }

    if (ops.length === 0) return sendError(res, 'No valid student attendance records', 400);

    await StudentAttendance.bulkWrite(ops);
    await logAudit(req, 'SAVE_ATTENDANCE', 'studentAttendance', null, {
      date,
      classroomId: classroomId || null,
      subjectId: subjectId || null,
      count: ops.length,
    });

    return sendSuccess(res, { savedCount: ops.length }, `Saved attendance for ${ops.length} student(s)`);
  } catch (err) {
    return next(err);
  }
}

export async function getAttendanceReport(req, res, next) {
  try {
    const month = String(req.query.month || new Date().toISOString().slice(0, 7)).trim();
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return sendError(res, 'Invalid month format (expected YYYY-MM)', 400);
    }

    const match = {
      deletedAt: null,
      date: { $regex: `^${escapeRegex(month)}-` },
    };
    const classroomId = normalizeId(req.query.classroomId);
    const branchId = normalizeId(req.query.branchId);
    const subjectId = normalizeId(req.query.subjectId);
    const teacherId = normalizeId(req.query.teacherId);
    if (classroomId && isValidObjectId(classroomId)) match.classroomId = new mongoose.Types.ObjectId(classroomId);
    if (branchId && isValidObjectId(branchId)) match.branchId = new mongoose.Types.ObjectId(branchId);
    if (subjectId && isValidObjectId(subjectId)) match.subjectId = new mongoose.Types.ObjectId(subjectId);
    if (teacherId && isValidObjectId(teacherId)) {
      const tObjId = new mongoose.Types.ObjectId(teacherId);
      const [tRooms, tSubjects] = await Promise.all([
        Classroom.find({ deletedAt: null, homeroomTeacherId: tObjId }).select('_id').lean(),
        Subject.find({ deletedAt: null, defaultTeacherId: tObjId }).select('_id gradeIds').lean(),
      ]);
      const roomIds = tRooms.map((r) => r._id);
      const subjIds = tSubjects.map((sb) => sb._id);
      const orClauses = [];
      if (roomIds.length > 0) orClauses.push({ classroomId: { $in: roomIds } });
      if (subjIds.length > 0) orClauses.push({ subjectId: { $in: subjIds } });
      if (orClauses.length > 0) {
        match.$or = orClauses;
      } else {
        return sendSuccess(res, { month, rows: [] });
      }
    }

    const agg = await StudentAttendance.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$studentId',
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
          excused: { $sum: { $cond: [{ $eq: ['$status', 'excused'] }, 1, 0] } },
        },
      },
    ]);

    const studentIds = agg.map((a) => a._id);
    const students = await Student.find({ _id: { $in: studentIds }, deletedAt: null })
      .select('studentCode fullNameEn fullNameKm gradeLevel classroom photoUrl')
      .lean();
    const stMap = new Map(students.map((s) => [String(s._id), s]));

    const rows = agg
      .map((a) => {
        const student = stMap.get(String(a._id));
        const attendanceRate = a.total > 0 ? Math.round(((a.present + a.late) / a.total) * 100) : 0;
        return {
          studentId: a._id,
          student: student || null,
          total: a.total,
          present: a.present,
          absent: a.absent,
          late: a.late,
          excused: a.excused,
          attendanceRate,
        };
      })
      .filter((r) => r.student)
      .sort((a, b) => (a.student.fullNameEn || '').localeCompare(b.student.fullNameEn || ''));

    return sendSuccess(res, { month, rows });
  } catch (err) {
    return next(err);
  }
}

/* ===========================
 * CERTIFICATES
 * =========================== */
export const certificateCrud = createCrudHandlers({
  Model: Certificate,
  resourceName: 'certificate',
  searchFields: ['certificateCode', 'verificationCode', 'title.en', 'title.km', 'signatoryName'],
  extraSearchFilter: async (_search, regex) => {
    const matchedStudents = await Student.find({
      deletedAt: null,
      $or: [{ studentCode: regex }, { fullNameEn: regex }, { fullNameKm: regex }],
    })
      .select('_id')
      .lean();
    return matchedStudents.length > 0 ? [{ studentId: { $in: matchedStudents.map((s) => s._id) } }] : [];
  },
  defaultSort: { issueDate: -1, createdAt: -1 },
  populate: [
    { path: 'studentId', match: { deletedAt: null }, select: 'studentCode fullNameEn fullNameKm photoUrl gradeLevel' },
    { path: 'templateId', match: { deletedAt: null }, select: 'code name primaryColor accentColor tagline defaultTitle defaultDescription layoutStyle fontStyle backgroundPattern backgroundOpacity introText completionText coursePrefix backgroundImageUrl frameImageUrl frameInsetPx framePadding contentScale contentGap verifyPosition signatureImageUrl showLogo showTagline showSeal showVerifyCode showSessions sealPosition dualSignatory signatory2Label signature2ImageUrl isDefault' },
    { path: 'branchId', match: { deletedAt: null }, select: 'code name logoUrl address phone' },
    { path: 'academicYearId', match: { deletedAt: null }, select: 'code name' },
    { path: 'gradeId', match: { deletedAt: null }, select: 'code name' },
    { path: 'subjectId', match: { deletedAt: null }, select: 'code name totalSessions' },
  ],
  beforeCreate: async (payload, req) => {
    if (!payload.studentId || !isValidObjectId(payload.studentId)) {
      throw badRequest('Please select a valid student');
    }
    const year = new Date().getFullYear();
    if (!payload.certificateCode?.trim()) {
      payload.certificateCode = generateShortCode(`CERT-${year}`, 5);
    } else {
      payload.certificateCode = payload.certificateCode.trim().toUpperCase();
    }
    if (!payload.verificationCode?.trim()) {
      payload.verificationCode = generateShortCode('VRF', 8);
    } else {
      payload.verificationCode = payload.verificationCode.trim().toUpperCase();
    }
    for (const key of ['templateId', 'branchId', 'academicYearId', 'gradeId', 'subjectId']) {
      if (!payload[key]) payload[key] = null;
    }
    payload.issuedBy = req.user?.id || null;
    return payload;
  },
  beforeUpdate: async (payload) => {
    for (const key of ['templateId', 'branchId', 'academicYearId', 'gradeId', 'subjectId']) {
      if (payload[key] === '') payload[key] = null;
    }
    return payload;
  },
});

export async function toggleCertificateStatus(req, res, next) {
  try {
    const cert = await Certificate.findOne({ _id: req.params.id, deletedAt: null });
    if (!cert) return sendError(res, 'Certificate not found', 404);
    cert.status = req.body.status === 'revoked' ? 'revoked' : 'issued';
    cert.updatedBy = req.user?.id || null;
    await cert.save();
    await logAudit(req, 'UPDATE_STATUS', 'certificate', cert._id, { status: cert.status });
    return sendSuccess(res, cert, `Certificate marked as ${cert.status}`);
  } catch (err) {
    return next(err);
  }
}

const baseCertificateTemplateCrud = createCrudHandlers({
  Model: CertificateTemplate,
  resourceName: 'certificateTemplate',
  searchFields: ['code', 'name.en', 'name.km'],
  defaultSort: { isDefault: -1, code: 1 },
  beforeCreate: async (payload) => {
    if (!payload.code?.trim()) throw badRequest('Template code is required');
    payload.code = payload.code.trim().toUpperCase().replace(/\s+/g, '-');
    if (payload.isDefault) {
      await CertificateTemplate.updateMany({ deletedAt: null }, { $set: { isDefault: false } });
    }
    return payload;
  },
  beforeUpdate: async (payload, existing) => {
    if (payload.code !== undefined) {
      payload.code = String(payload.code).trim().toUpperCase().replace(/\s+/g, '-');
    }
    if (payload.isDefault) {
      await CertificateTemplate.updateMany({ _id: { $ne: existing._id }, deletedAt: null }, { $set: { isDefault: false } });
    }
    return payload;
  },
});

export const certificateTemplateCrud = {
  ...baseCertificateTemplateCrud,
  list: async (req, res, next) => {
    try {
      const { page, limit, skip, search } = parsePagination(req.query);
      const filter = { deletedAt: null };
      if (req.query.isActive === 'true' || req.query.isActive === 'false') {
        filter.isActive = req.query.isActive === 'true';
      }
      if (req.query.layoutStyle) {
        filter.layoutStyle = String(req.query.layoutStyle).trim();
      }
      if (search) {
        const regex = new RegExp(escapeRegex(search), 'i');
        filter.$or = ['code', 'name.en', 'name.km'].map((f) => ({ [f]: regex }));
      }

      const [items, total, counts] = await Promise.all([
        CertificateTemplate.find(filter)
          .sort({ isDefault: -1, code: 1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        CertificateTemplate.countDocuments(filter),
        Certificate.aggregate([
          { $match: { deletedAt: null, templateId: { $ne: null } } },
          { $group: { _id: '$templateId', count: { $sum: 1 } } },
        ]),
      ]);

      const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
      const enriched = items.map((tpl) => ({
        ...tpl,
        usageCount: countMap.get(String(tpl._id)) || 0,
      }));
      return sendPaginated(res, enriched, total, page, limit);
    } catch (err) {
      return next(err);
    }
  },
};

export async function duplicateCertificateTemplate(req, res, next) {
  try {
    const source = await CertificateTemplate.findOne({ _id: req.params.id, deletedAt: null }).lean();
    if (!source) return sendError(res, 'Certificate template not found', 404);

    const { _id, createdAt, updatedAt, deletedAt, __v, isDefault, ...rest } = source;
    const suffix = String(Date.now()).slice(-4);
    const cloned = await CertificateTemplate.create({
      ...rest,
      code: `${source.code}-COPY-${suffix}`,
      name: {
        en: `${source.name?.en || source.code} (Copy)`,
        km: source.name?.km ? `${source.name.km} (ចម្លង)` : `${source.code} (Copy)`,
      },
      isDefault: false,
      createdBy: req.user?.id || null,
    });
    await logAudit(req, 'DUPLICATE', 'certificateTemplate', cloned._id, { sourceId: source._id });
    return sendSuccess(res, cloned, 'Certificate template duplicated', 201);
  } catch (err) {
    return next(err);
  }
}

export async function toggleCertificateTemplateStatus(req, res, next) {
  try {
    const tpl = await CertificateTemplate.findOne({ _id: req.params.id, deletedAt: null });
    if (!tpl) return sendError(res, 'Certificate template not found', 404);
    tpl.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !tpl.isActive;
    tpl.updatedBy = req.user?.id || null;
    await tpl.save();
    await logAudit(req, 'TOGGLE_ACTIVE', 'certificateTemplate', tpl._id, { isActive: tpl.isActive });
    return sendSuccess(res, tpl, tpl.isActive ? 'Template activated' : 'Template hidden');
  } catch (err) {
    return next(err);
  }
}

export async function setDefaultCertificateTemplate(req, res, next) {
  try {
    const tpl = await CertificateTemplate.findOne({ _id: req.params.id, deletedAt: null });
    if (!tpl) return sendError(res, 'Certificate template not found', 404);
    await CertificateTemplate.updateMany({ deletedAt: null }, { $set: { isDefault: false } });
    tpl.isDefault = true;
    tpl.isActive = true;
    tpl.updatedBy = req.user?.id || null;
    await tpl.save();
    await logAudit(req, 'SET_DEFAULT', 'certificateTemplate', tpl._id, { code: tpl.code });
    return sendSuccess(res, tpl, `${tpl.name?.en || tpl.code} is now the default template`);
  } catch (err) {
    return next(err);
  }
}

/* ===========================
 * PROMOTIONS & DISCOUNTS
 * =========================== */
export const promotionCrud = createCrudHandlers({
  Model: Promotion,
  resourceName: 'promotion',
  searchFields: ['code', 'name.en', 'name.km'],
  defaultSort: { isActive: -1, createdAt: -1 },
  populate: [
    { path: 'applicableGradeIds', match: { deletedAt: null }, select: 'code name' },
    { path: 'applicableBranchIds', match: { deletedAt: null }, select: 'code name' },
  ],
  beforeCreate: async (payload) => {
    if (!payload.code?.trim()) throw badRequest('Promotion code is required');
    payload.code = payload.code.trim().toUpperCase().replace(/\s+/g, '');
    if (Array.isArray(payload.applicableGradeIds)) {
      payload.applicableGradeIds = [...new Set(payload.applicableGradeIds.map(normalizeId).filter((id) => id && isValidObjectId(id)))];
    }
    if (Array.isArray(payload.applicableBranchIds)) {
      payload.applicableBranchIds = [...new Set(payload.applicableBranchIds.map(normalizeId).filter((id) => id && isValidObjectId(id)))];
    }
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.code !== undefined) {
      payload.code = String(payload.code).trim().toUpperCase().replace(/\s+/g, '');
    }
    if (Array.isArray(payload.applicableGradeIds)) {
      payload.applicableGradeIds = [...new Set(payload.applicableGradeIds.map(normalizeId).filter((id) => id && isValidObjectId(id)))];
    }
    if (Array.isArray(payload.applicableBranchIds)) {
      payload.applicableBranchIds = [...new Set(payload.applicableBranchIds.map(normalizeId).filter((id) => id && isValidObjectId(id)))];
    }
    return payload;
  },
});

export async function togglePromotionStatus(req, res, next) {
  try {
    const promo = await Promotion.findOne({ _id: req.params.id, deletedAt: null });
    if (!promo) return sendError(res, 'Promotion not found', 404);
    promo.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !promo.isActive;
    promo.updatedBy = req.user?.id || null;
    await promo.save();
    await logAudit(req, 'TOGGLE_ACTIVE', 'promotion', promo._id, { isActive: promo.isActive });
    return sendSuccess(res, promo, promo.isActive ? 'Promotion activated' : 'Promotion hidden');
  } catch (err) {
    return next(err);
  }
}

export async function calculatePromotionDiscount(req, res, next) {
  try {
    const { code = '', promotionId = null, baseTuitionUsd = 0, gradeId = null, branchId = null } = req.body || {};
    const base = Math.max(0, Number(baseTuitionUsd) || 0);

    const query = { deletedAt: null };
    if (promotionId && isValidObjectId(promotionId)) {
      query._id = promotionId;
    } else if (String(code).trim()) {
      query.code = String(code).trim().toUpperCase();
    } else {
      return sendError(res, 'Please provide a promotion code or ID', 400);
    }

    const promo = await Promotion.findOne(query).lean();
    if (!promo) return sendError(res, 'Promotion code not found', 404);
    if (!promo.isActive) return sendError(res, 'Promotion is currently inactive', 400);

    const now = new Date();
    if (promo.startDate && new Date(promo.startDate) > now) {
      return sendError(res, 'Promotion has not started yet', 400);
    }
    if (promo.endDate && new Date(promo.endDate) < now) {
      return sendError(res, 'Promotion has expired', 400);
    }
    if (promo.usageLimit > 0 && promo.usedCount >= promo.usageLimit) {
      return sendError(res, 'Promotion usage limit has been reached', 400);
    }
    if (promo.applicableGradeIds?.length > 0 && gradeId) {
      const allowed = promo.applicableGradeIds.map(String).includes(String(gradeId));
      if (!allowed) return sendError(res, 'Promotion does not apply to the selected grade', 400);
    }
    if (promo.applicableBranchIds?.length > 0 && branchId) {
      const allowed = promo.applicableBranchIds.map(String).includes(String(branchId));
      if (!allowed) return sendError(res, 'Promotion does not apply to the selected branch', 400);
    }

    let discountAmountUsd = 0;
    if (promo.discountType === 'percentage') {
      discountAmountUsd = (base * (promo.discountValue || 0)) / 100;
      if (promo.maxDiscountUsd > 0) {
        discountAmountUsd = Math.min(discountAmountUsd, promo.maxDiscountUsd);
      }
    } else {
      discountAmountUsd = promo.discountValue || 0;
    }
    discountAmountUsd = Math.round(Math.min(base, Math.max(0, discountAmountUsd)) * 100) / 100;
    const finalTuitionFeeUsd = Math.round(Math.max(0, base - discountAmountUsd) * 100) / 100;

    return sendSuccess(res, {
      promotion: {
        _id: promo._id,
        code: promo.code,
        name: promo.name,
        discountType: promo.discountType,
        discountValue: promo.discountValue,
      },
      baseTuitionUsd: base,
      discountAmountUsd,
      finalTuitionFeeUsd,
    });
  } catch (err) {
    return next(err);
  }
}
