import mongoose from 'mongoose';
import {
  AcademicYear,
  StudyShift,
  GradeLevel,
  Subject,
  Classroom,
  Student,
  TeacherStaff,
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

/**
 * Sync legacy string fields on Student (`academicYear`, `gradeLevel`, `studyShift`, `classroom`)
 * whenever normalized ObjectId references are supplied.
 */
export async function syncStudentAcademicStrings(payload) {
  const nextPayload = { ...payload };

  const ayId = normalizeId(nextPayload.academicYearId);
  if (nextPayload.branchId !== undefined) {
    const brId = normalizeId(nextPayload.branchId);
    nextPayload.branchId = brId && isValidObjectId(brId) ? brId : null;
  }
  if (nextPayload.academicYearId !== undefined) {
    if (ayId && isValidObjectId(ayId)) {
      const ay = await AcademicYear.findOne({ _id: ayId, deletedAt: null }).lean();
      if (!ay) throw badRequest('Selected academic year not found');
      nextPayload.academicYearId = ay._id;
      nextPayload.academicYear = ay.code;
    } else if (ayId === null) {
      nextPayload.academicYearId = null;
    }
  }

  const gradeId = normalizeId(nextPayload.gradeId);
  if (nextPayload.gradeId !== undefined) {
    if (gradeId && isValidObjectId(gradeId)) {
      const grade = await GradeLevel.findOne({ _id: gradeId, deletedAt: null }).lean();
      if (!grade) throw badRequest('Selected grade level not found');
      nextPayload.gradeId = grade._id;
      nextPayload.gradeLevel = grade.name?.en || grade.code;
    } else if (gradeId === null) {
      nextPayload.gradeId = null;
    }
  }

  const shiftId = normalizeId(nextPayload.shiftId);
  if (nextPayload.shiftId !== undefined) {
    if (shiftId && isValidObjectId(shiftId)) {
      const shift = await StudyShift.findOne({ _id: shiftId, deletedAt: null }).lean();
      if (!shift) throw badRequest('Selected shift not found');
      nextPayload.shiftId = shift._id;
      nextPayload.studyShift = shift.code;
    } else if (shiftId === null) {
      nextPayload.shiftId = null;
    }
  }

  const classroomId = normalizeId(nextPayload.classroomId);
  if (nextPayload.classroomId !== undefined) {
    if (classroomId && isValidObjectId(classroomId)) {
      const room = await Classroom.findOne({ _id: classroomId, deletedAt: null }).lean();
      if (!room) throw badRequest('Selected classroom not found');
      nextPayload.classroomId = room._id;
      nextPayload.classroom = room.name?.en || room.code;
    } else if (classroomId === null) {
      nextPayload.classroomId = null;
    }
  }

  if (Array.isArray(nextPayload.subjectIds)) {
    const cleanIds = [...new Set(nextPayload.subjectIds.map(normalizeId).filter((id) => id && isValidObjectId(id)))];
    nextPayload.subjectIds = cleanIds;
  }

  return nextPayload;
}

export const academicYearCrud = createCrudHandlers({
  Model: AcademicYear,
  resourceName: 'academicYear',
  searchFields: ['code', 'name.en', 'name.km'],
  defaultSort: { isCurrent: -1, code: -1 },
  beforeCreate: async (payload) => {
    if (!payload.code?.trim()) throw badRequest('Academic year code is required');
    if (payload.isCurrent) {
      await AcademicYear.updateMany({ deletedAt: null }, { $set: { isCurrent: false } });
      if (!payload.status) payload.status = 'active';
    }
    return payload;
  },
  beforeUpdate: async (payload, existing) => {
    if (payload.isCurrent) {
      await AcademicYear.updateMany({ _id: { $ne: existing._id }, deletedAt: null }, { $set: { isCurrent: false } });
    }
    return payload;
  },
});

export async function setCurrentAcademicYear(req, res, next) {
  try {
    const year = await AcademicYear.findOne({ _id: req.params.id, deletedAt: null });
    if (!year) return sendError(res, 'Academic year not found', 404);

    await AcademicYear.updateMany({ deletedAt: null }, { $set: { isCurrent: false } });
    year.isCurrent = true;
    year.isActive = true;
    year.status = 'active';
    year.updatedBy = req.user?.id || null;
    await year.save();

    invalidateCacheByPrefix('admin:');
    await logAudit(req, 'SET_CURRENT', 'academicYear', year._id, { code: year.code });
    return sendSuccess(res, year, `${year.code} is now the current academic year`);
  } catch (err) {
    return next(err);
  }
}

export const shiftCrud = createCrudHandlers({
  Model: StudyShift,
  resourceName: 'studyShift',
  searchFields: ['code', 'name.en', 'name.km'],
  defaultSort: { order: 1, createdAt: 1 },
  beforeCreate: async (payload) => {
    if (!payload.code?.trim()) throw badRequest('Shift code is required');
    payload.code = payload.code.trim().toLowerCase().replace(/\s+/g, '_');
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.code !== undefined) {
      if (!String(payload.code).trim()) throw badRequest('Shift code is required');
      payload.code = String(payload.code).trim().toLowerCase().replace(/\s+/g, '_');
    }
    return payload;
  },
});

export const gradeCrud = createCrudHandlers({
  Model: GradeLevel,
  resourceName: 'gradeLevel',
  searchFields: ['code', 'name.en', 'name.km', 'stage'],
  defaultSort: { order: 1, code: 1 },
  beforeCreate: async (payload) => {
    if (!payload.code?.trim()) throw badRequest('Grade code is required');
    payload.code = payload.code.trim().toUpperCase();
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.code !== undefined) {
      if (!String(payload.code).trim()) throw badRequest('Grade code is required');
      payload.code = String(payload.code).trim().toUpperCase();
    }
    return payload;
  },
});

export const subjectCrud = createCrudHandlers({
  Model: Subject,
  resourceName: 'subject',
  searchFields: ['code', 'name.en', 'name.km', 'type'],
  defaultSort: { type: 1, code: 1 },
  populate: [
    { path: 'gradeIds', match: { deletedAt: null }, select: 'code name stage' },
    { path: 'defaultTeacherId', match: { deletedAt: null }, select: 'staffCode fullName position' },
  ],
  beforeCreate: async (payload) => {
    if (!payload.code?.trim()) throw badRequest('Subject code is required');
    payload.code = payload.code.trim().toUpperCase();
    if (!payload.defaultTeacherId) payload.defaultTeacherId = null;
    if (Array.isArray(payload.gradeIds)) {
      payload.gradeIds = [...new Set(payload.gradeIds.map(normalizeId).filter((id) => id && isValidObjectId(id)))];
    }
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.code !== undefined) {
      if (!String(payload.code).trim()) throw badRequest('Subject code is required');
      payload.code = String(payload.code).trim().toUpperCase();
    }
    if (payload.defaultTeacherId === '') payload.defaultTeacherId = null;
    if (Array.isArray(payload.gradeIds)) {
      payload.gradeIds = [...new Set(payload.gradeIds.map(normalizeId).filter((id) => id && isValidObjectId(id)))];
    }
    return payload;
  },
});

const baseClassroomCrud = createCrudHandlers({
  Model: Classroom,
  resourceName: 'classroom',
  searchFields: ['code', 'name.en', 'name.km', 'roomNumber', 'building'],
  defaultSort: { building: 1, code: 1 },
  populate: [
    { path: 'academicYearId', select: 'code name isCurrent status' },
    { path: 'gradeId', select: 'code name stage' },
    { path: 'shiftId', select: 'code name startTime endTime' },
    { path: 'homeroomTeacherId', select: 'staffCode fullName position' },
  ],
  beforeCreate: async (payload) => {
    if (!payload.code?.trim()) throw badRequest('Classroom code is required');
    payload.code = payload.code.trim().toUpperCase();
    for (const refKey of ['academicYearId', 'gradeId', 'shiftId', 'homeroomTeacherId']) {
      if (!payload[refKey]) payload[refKey] = null;
    }
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.code !== undefined) {
      if (!String(payload.code).trim()) throw badRequest('Classroom code is required');
      payload.code = String(payload.code).trim().toUpperCase();
    }
    for (const refKey of ['academicYearId', 'gradeId', 'shiftId', 'homeroomTeacherId']) {
      if (payload[refKey] === '') payload[refKey] = null;
    }
    return payload;
  },
});

export const classroomCrud = {
  ...baseClassroomCrud,
  list: async (req, res, next) => {
    try {
      const { page, limit, skip, search } = parsePagination(req.query);
      const filter = { deletedAt: null };
      if (req.query.academicYearId) filter.academicYearId = req.query.academicYearId;
      if (req.query.gradeId) filter.gradeId = req.query.gradeId;
      if (req.query.shiftId) filter.shiftId = req.query.shiftId;
      if (req.query.roomType) filter.roomType = String(req.query.roomType).trim();
      if (req.query.isActive === 'true' || req.query.isActive === 'false') {
        filter.isActive = req.query.isActive === 'true';
      }
      if (search) {
        const regex = new RegExp(escapeRegex(search), 'i');
        filter.$or = ['code', 'name.en', 'name.km', 'roomNumber', 'building'].map((f) => ({ [f]: regex }));
      }

      const [items, total, counts] = await Promise.all([
        Classroom.find(filter)
          .sort({ building: 1, code: 1 })
          .skip(skip)
          .limit(limit)
          .populate([
            { path: 'academicYearId', match: { deletedAt: null }, select: 'code name isCurrent status' },
            { path: 'gradeId', match: { deletedAt: null }, select: 'code name stage' },
            { path: 'shiftId', match: { deletedAt: null }, select: 'code name startTime endTime' },
            { path: 'homeroomTeacherId', match: { deletedAt: null }, select: 'staffCode fullName position' },
          ])
          .lean(),
        Classroom.countDocuments(filter),
        Student.aggregate([
          { $match: { deletedAt: null, enrollmentStatus: 'active', classroomId: { $ne: null } } },
          { $group: { _id: '$classroomId', count: { $sum: 1 } } },
        ]),
      ]);

      const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
      const enriched = items.map((room) => ({
        ...room,
        studentCount: countMap.get(String(room._id)) || 0,
      }));
      return sendPaginated(res, enriched, total, page, limit);
    } catch (err) {
      return next(err);
    }
  },
};

export async function getAcademicsOverview(_req, res, next) {
  try {
    const [
      academicYears,
      shifts,
      grades,
      subjects,
      classrooms,
      totalStudents,
      assignedStudents,
      currentYear,
    ] = await Promise.all([
      AcademicYear.countDocuments({ deletedAt: null, isActive: true }),
      StudyShift.countDocuments({ deletedAt: null, isActive: true }),
      GradeLevel.countDocuments({ deletedAt: null, isActive: true }),
      Subject.countDocuments({ deletedAt: null, isActive: true }),
      Classroom.countDocuments({ deletedAt: null, isActive: true }),
      Student.countDocuments({ deletedAt: null }),
      Student.countDocuments({
        deletedAt: null,
        $or: [{ classroomId: { $ne: null } }, { gradeId: { $ne: null } }],
      }),
      AcademicYear.findOne({ deletedAt: null, isCurrent: true }).lean(),
    ]);

    return sendSuccess(res, {
      academicYears,
      shifts,
      grades,
      subjects,
      classrooms,
      totalStudents,
      assignedStudents,
      currentYear: currentYear || null,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAcademicsOptions(_req, res, next) {
  try {
    const [academicYears, shifts, grades, subjects, classrooms, teachers, counts] = await Promise.all([
      AcademicYear.find({ deletedAt: null, isActive: true }).sort({ isCurrent: -1, code: -1 }).lean(),
      StudyShift.find({ deletedAt: null, isActive: true }).sort({ order: 1, code: 1 }).lean(),
      GradeLevel.find({ deletedAt: null, isActive: true }).sort({ order: 1, code: 1 }).lean(),
      Subject.find({ deletedAt: null, isActive: true })
        .sort({ type: 1, code: 1 })
        .populate({ path: 'gradeIds', match: { deletedAt: null }, select: 'code name stage' })
        .populate({ path: 'defaultTeacherId', match: { deletedAt: null }, select: 'staffCode fullName' })
        .lean(),
      Classroom.find({ deletedAt: null, isActive: true })
        .sort({ building: 1, code: 1 })
        .populate([
          { path: 'academicYearId', select: 'code name isCurrent' },
          { path: 'gradeId', select: 'code name stage' },
          { path: 'shiftId', select: 'code name startTime endTime' },
          { path: 'homeroomTeacherId', select: 'staffCode fullName' },
        ])
        .lean(),
      TeacherStaff.find({ deletedAt: null, isActive: true })
        .select('staffCode fullName position department')
        .sort({ 'fullName.en': 1 })
        .lean(),
      Student.aggregate([
        { $match: { deletedAt: null, enrollmentStatus: 'active', classroomId: { $ne: null } } },
        { $group: { _id: '$classroomId', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const classroomsWithCount = classrooms.map((room) => ({
      ...room,
      studentCount: countMap.get(String(room._id)) || 0,
    }));

    return sendSuccess(res, {
      academicYears,
      shifts,
      grades,
      subjects,
      classrooms: classroomsWithCount,
      teachers,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getClassroomStudents(req, res, next) {
  try {
    const room = await Classroom.findOne({ _id: req.params.id, deletedAt: null })
      .populate([
        { path: 'academicYearId', select: 'code name' },
        { path: 'gradeId', select: 'code name stage' },
        { path: 'shiftId', select: 'code name startTime endTime' },
        { path: 'homeroomTeacherId', select: 'staffCode fullName' },
      ])
      .lean();
    if (!room) return sendError(res, 'Classroom not found', 404);

    const students = await Student.find({ deletedAt: null, classroomId: room._id })
      .select('studentCode fullNameEn fullNameKm gender gradeLevel academicYear studyShift enrollmentStatus tuitionStatus photoUrl subjectIds')
      .populate('subjectIds', 'code name type')
      .sort({ fullNameEn: 1 })
      .lean();

    return sendSuccess(res, {
      classroom: { ...room, studentCount: students.length },
      students,
    });
  } catch (err) {
    return next(err);
  }
}

export async function assignStudentAcademics(req, res, next) {
  try {
    const student = await Student.findOne({ _id: req.params.id, deletedAt: null });
    if (!student) return sendError(res, 'Student not found', 404);

    const {
      academicYearId,
      gradeId,
      shiftId,
      classroomId,
      subjectIds,
      forceCapacity = false,
      note = '',
    } = req.body || {};

    const synced = await syncStudentAcademicStrings({
      ...(academicYearId !== undefined ? { academicYearId } : {}),
      ...(gradeId !== undefined ? { gradeId } : {}),
      ...(shiftId !== undefined ? { shiftId } : {}),
      ...(classroomId !== undefined ? { classroomId } : {}),
      ...(subjectIds !== undefined ? { subjectIds } : {}),
    });

    // Check classroom capacity if moving student into a new classroom
    if (
      synced.classroomId &&
      String(synced.classroomId) !== String(student.classroomId || '') &&
      !forceCapacity
    ) {
      const room = await Classroom.findOne({ _id: synced.classroomId, deletedAt: null }).lean();
      if (room) {
        const occupied = await Student.countDocuments({
          deletedAt: null,
          enrollmentStatus: 'active',
          classroomId: room._id,
          _id: { $ne: student._id },
        });
        if (occupied >= (room.capacity || 30)) {
          return sendError(
            res,
            `Classroom "${room.name?.en || room.code}" is full (${occupied}/${room.capacity}). Enable override to force assign.`,
            409
          );
        }
      }
    }

    Object.assign(student, synced);
    student.updatedBy = req.user?.id || null;
    student.assignmentHistory.push({
      academicYear: student.academicYear || '',
      gradeLevel: student.gradeLevel || '',
      shiftLabel: student.studyShift || '',
      classroom: student.classroom || '',
      subjectCount: Array.isArray(student.subjectIds) ? student.subjectIds.length : 0,
      assignedAt: new Date(),
      assignedBy: req.user?.id || null,
      note: String(note || '').trim(),
    });
    await student.save();

    const populated = await Student.findById(student._id)
      .populate([
        { path: 'academicYearId', select: 'code name isCurrent' },
        { path: 'gradeId', select: 'code name stage defaultTuitionFeeUsd' },
        { path: 'shiftId', select: 'code name startTime endTime' },
        { path: 'classroomId', select: 'code name roomNumber building capacity' },
        { path: 'subjectIds', select: 'code name type hoursPerWeek' },
      ])
      .lean();

    invalidateCacheByPrefix('admin:');
    await logAudit(req, 'ASSIGN_ACADEMICS', 'student', student._id, {
      classroomId: student.classroomId,
      gradeId: student.gradeId,
      shiftId: student.shiftId,
      academicYearId: student.academicYearId,
      subjectCount: student.subjectIds?.length || 0,
    });
    return sendSuccess(res, populated, 'Student academic assignment updated');
  } catch (err) {
    return next(err);
  }
}

export async function bulkAssignStudentsAcademics(req, res, next) {
  try {
    const {
      studentIds = [],
      academicYearId,
      gradeId,
      shiftId,
      classroomId,
      subjectIds,
      subjectMode = 'replace', // 'replace' | 'add'
      forceCapacity = false,
      note = '',
    } = req.body || {};

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return sendError(res, 'Please select at least one student', 400);
    }

    const validIds = [...new Set(studentIds.map(normalizeId).filter((id) => id && isValidObjectId(id)))];
    if (validIds.length === 0) {
      return sendError(res, 'No valid student IDs provided', 400);
    }

    const synced = await syncStudentAcademicStrings({
      ...(academicYearId ? { academicYearId } : {}),
      ...(gradeId ? { gradeId } : {}),
      ...(shiftId ? { shiftId } : {}),
      ...(classroomId ? { classroomId } : {}),
      ...(Array.isArray(subjectIds) ? { subjectIds } : {}),
    });

    if (synced.classroomId && !forceCapacity) {
      const room = await Classroom.findOne({ _id: synced.classroomId, deletedAt: null }).lean();
      if (room) {
        const occupiedOthers = await Student.countDocuments({
          deletedAt: null,
          enrollmentStatus: 'active',
          classroomId: room._id,
          _id: { $nin: validIds },
        });
        const projected = occupiedOthers + validIds.length;
        if (projected > (room.capacity || 30)) {
          return sendError(
            res,
            `Classroom "${room.name?.en || room.code}" capacity would be exceeded (${projected}/${room.capacity}). Enable override to force assign.`,
            409
          );
        }
      }
    }

    const students = await Student.find({ _id: { $in: validIds }, deletedAt: null });
    let updatedCount = 0;

    for (const student of students) {
      if (synced.academicYearId) {
        student.academicYearId = synced.academicYearId;
        student.academicYear = synced.academicYear;
      }
      if (synced.gradeId) {
        student.gradeId = synced.gradeId;
        student.gradeLevel = synced.gradeLevel;
      }
      if (synced.shiftId) {
        student.shiftId = synced.shiftId;
        student.studyShift = synced.studyShift;
      }
      if (synced.classroomId) {
        student.classroomId = synced.classroomId;
        student.classroom = synced.classroom;
      }
      if (Array.isArray(synced.subjectIds)) {
        if (subjectMode === 'add') {
          const existing = (student.subjectIds || []).map((id) => String(id));
          student.subjectIds = [...new Set([...existing, ...synced.subjectIds.map(String)])];
        } else {
          student.subjectIds = synced.subjectIds;
        }
      }

      student.updatedBy = req.user?.id || null;
      student.assignmentHistory.push({
        academicYear: student.academicYear || '',
        gradeLevel: student.gradeLevel || '',
        shiftLabel: student.studyShift || '',
        classroom: student.classroom || '',
        subjectCount: Array.isArray(student.subjectIds) ? student.subjectIds.length : 0,
        assignedAt: new Date(),
        assignedBy: req.user?.id || null,
        note: String(note || 'Bulk assignment').trim(),
      });
      await student.save();
      updatedCount += 1;
    }

    invalidateCacheByPrefix('admin:');
    await logAudit(req, 'BULK_ASSIGN_ACADEMICS', 'student', null, {
      updatedCount,
      classroomId: synced.classroomId || null,
      gradeId: synced.gradeId || null,
      shiftId: synced.shiftId || null,
      academicYearId: synced.academicYearId || null,
      subjectMode,
    });

    return sendSuccess(res, { updatedCount }, `Successfully assigned ${updatedCount} student(s)`);
  } catch (err) {
    return next(err);
  }
}
