import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  StudentShiftTransfer,
  Student,
  StudyShift,
  Classroom,
} from '../models/index.js';
import { sendSuccess, sendPaginated, sendError } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/pagination.js';
import { logAudit } from '../middlewares/audit.js';
import { escapeRegex } from '../utils/validators.js';

function isValidObjectId(id) {
  return Boolean(id) && mongoose.Types.ObjectId.isValid(String(id));
}

function generateCode(prefix = 'TR', len = 5) {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(len).toString('hex').toUpperCase().slice(0, len);
  return `${prefix}-${year}-${rand}`;
}

function shiftLabel(shift) {
  if (!shift) return '';
  const name = shift.name?.en || shift.code || '';
  const time = shift.startTime && shift.endTime ? ` (${shift.startTime}–${shift.endTime})` : '';
  return `${name}${time}`.trim();
}

async function applyTransferToStudent(transfer, req) {
  const student = await Student.findOne({ _id: transfer.studentId, deletedAt: null });
  if (!student) {
    const err = new Error('Student not found');
    err.statusCode = 404;
    throw err;
  }

  let toShift = null;
  if (transfer.toShiftId) {
    toShift = await StudyShift.findOne({ _id: transfer.toShiftId, deletedAt: null }).lean();
    if (!toShift) {
      const err = new Error('Target shift not found');
      err.statusCode = 404;
      throw err;
    }
    student.shiftId = toShift._id;
    student.studyShift = toShift.code || toShift.name?.en || student.studyShift;
  } else {
    // Custom time/day transfer
    student.shiftId = null;
    student.studyShift = transfer.toShiftLabel || 'Custom Schedule';
  }

  if (transfer.toClassroomId) {
    const toRoom = await Classroom.findOne({ _id: transfer.toClassroomId, deletedAt: null }).lean();
    if (toRoom) {
      student.classroomId = toRoom._id;
      student.classroom = toRoom.name?.en || toRoom.code || student.classroom;
    }
  }

  const historyNote = `Shift transfer ${transfer.transferCode}: ${transfer.fromShiftLabel || '—'} → ${transfer.toShiftLabel || shiftLabel(toShift)}${transfer.reason ? ` (${transfer.reason})` : ''}`;
  student.assignmentHistory = [
    ...(student.assignmentHistory || []),
    {
      academicYear: student.academicYear || '',
      gradeLevel: student.gradeLevel || '',
      shiftLabel: transfer.toShiftLabel || shiftLabel(toShift),
      classroom: student.classroom || '',
      subjectCount: (student.subjectIds || []).length,
      assignedAt: new Date(),
      assignedBy: req.user?.id || null,
      note: historyNote,
    },
  ];
  student.updatedBy = req.user?.id || null;
  await student.save();

  transfer.status = 'completed';
  transfer.processedBy = req.user?.id || null;
  transfer.processedAt = new Date();
  transfer.updatedBy = req.user?.id || null;
  await transfer.save();
}

export async function listShiftTransfers(req, res, next) {
  try {
    const { page, limit: rawLimit, search } = parsePagination(req.query);
    const limit = Math.min(Math.max(rawLimit || 50, 1), 200);
    const skip = (page - 1) * limit;
    const filter = { deletedAt: null };
    if (req.query.branchId && isValidObjectId(req.query.branchId)) filter.branchId = req.query.branchId;
    if (req.query.studentId && isValidObjectId(req.query.studentId)) filter.studentId = req.query.studentId;
    if (req.query.status && ['pending', 'completed', 'rejected'].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const matchedStudents = await Student.find({
        deletedAt: null,
        $or: [{ studentCode: regex }, { fullNameEn: regex }, { fullNameKm: regex }],
      })
        .select('_id')
        .lean();
      const orClauses = [{ transferCode: regex }, { reason: regex }, { fromShiftLabel: regex }, { toShiftLabel: regex }];
      if (matchedStudents.length > 0) {
        orClauses.push({ studentId: { $in: matchedStudents.map((s) => s._id) } });
      }
      filter.$or = orClauses;
    }

    const [items, total] = await Promise.all([
      StudentShiftTransfer.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({ path: 'studentId', match: { deletedAt: null }, select: 'studentCode fullNameEn fullNameKm gradeLevel photoUrl' })
        .populate({ path: 'branchId', match: { deletedAt: null }, select: 'code name phone email address logoUrl' })
        .populate({ path: 'processedBy', select: 'fullName email' })
        .lean(),
      StudentShiftTransfer.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function createShiftTransfer(req, res, next) {
  try {
    const {
      studentId,
      toShiftId,
      customDays = '',
      customStartTime = '',
      customEndTime = '',
      toClassroomId = null,
      effectiveDate,
      reason,
      notes = '',
      applyNow = true,
    } = req.body;

    const isCustom = !toShiftId || toShiftId === 'custom';
    if (!isValidObjectId(studentId)) return sendError(res, 'Please select a valid student', 400);
    if (!isCustom && !isValidObjectId(toShiftId)) return sendError(res, 'Please select a target shift/time', 400);
    if (isCustom && (!customStartTime || !customEndTime)) {
      return sendError(res, 'Please provide start time and end time for custom schedule', 400);
    }
    if (!String(reason || '').trim()) return sendError(res, 'Transfer reason is required', 400);

    const [student, toShift] = await Promise.all([
      Student.findOne({ _id: studentId, deletedAt: null })
        .populate({ path: 'shiftId', match: { deletedAt: null }, select: 'code name startTime endTime' })
        .populate({ path: 'classroomId', match: { deletedAt: null }, select: 'code name' })
        .lean(),
      isCustom ? Promise.resolve(null) : StudyShift.findOne({ _id: toShiftId, deletedAt: null }).lean(),
    ]);

    if (!student) return sendError(res, 'Student not found', 404);
    if (!isCustom && !toShift) return sendError(res, 'Target shift not found', 404);

    let toRoom = null;
    if (toClassroomId && isValidObjectId(toClassroomId)) {
      toRoom = await Classroom.findOne({ _id: toClassroomId, deletedAt: null }).lean();
    }

    const customLabel = `${String(customDays || '').trim() || 'Custom'} (${customStartTime}–${customEndTime})`.trim();
    const targetShiftLabel = isCustom ? customLabel : shiftLabel(toShift);

    if (!isCustom) {
      const sameShift = String(student.shiftId?._id || '') === String(toShift._id);
      const sameRoom = !toRoom || String(student.classroomId?._id || '') === String(toRoom._id);
      if (sameShift && sameRoom) {
        return sendError(res, 'Student is already in that shift and classroom', 400);
      }
    }

    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(String(effectiveDate || ''))
      ? String(effectiveDate)
      : new Date().toISOString().slice(0, 10);

    const transfer = await StudentShiftTransfer.create({
      transferCode: generateCode('TR', 5),
      studentId: student._id,
      branchId: student.branchId || null,
      fromShiftId: student.shiftId?._id || null,
      fromShiftLabel: shiftLabel(student.shiftId) || student.studyShift || '—',
      toShiftId: isCustom ? null : toShift._id,
      toShiftLabel: targetShiftLabel,
      customDays: isCustom ? String(customDays || '').trim() : '',
      customStartTime: isCustom ? String(customStartTime).trim() : '',
      customEndTime: isCustom ? String(customEndTime).trim() : '',
      fromClassroomId: student.classroomId?._id || null,
      fromClassroomLabel: student.classroomId?.name?.en || student.classroom || '',
      toClassroomId: toRoom?._id || null,
      toClassroomLabel: toRoom ? (toRoom.name?.en || toRoom.code) : '',
      effectiveDate: safeDate,
      reason: String(reason).trim(),
      notes: String(notes || '').trim(),
      status: 'pending',
      createdBy: req.user?.id || null,
    });

    if (applyNow) {
      await applyTransferToStudent(transfer, req);
    }

    await logAudit(req, applyNow ? 'TRANSFER_SHIFT_APPLY' : 'TRANSFER_SHIFT_REQUEST', 'studentShiftTransfer', transfer._id, {
      transferCode: transfer.transferCode,
      studentId: student._id,
      fromShift: transfer.fromShiftLabel,
      toShift: transfer.toShiftLabel,
    });

    return sendSuccess(
      res,
      transfer,
      applyNow ? 'Student shift transferred successfully' : 'Shift transfer request submitted for approval',
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function approveShiftTransfer(req, res, next) {
  try {
    const transfer = await StudentShiftTransfer.findOne({ _id: req.params.id, deletedAt: null });
    if (!transfer) return sendError(res, 'Transfer record not found', 404);
    if (transfer.status !== 'pending') return sendError(res, `Transfer is already ${transfer.status}`, 400);

    await applyTransferToStudent(transfer, req);
    await logAudit(req, 'APPROVE_SHIFT_TRANSFER', 'studentShiftTransfer', transfer._id, { transferCode: transfer.transferCode });
    return sendSuccess(res, transfer, 'Shift transfer approved and applied to student');
  } catch (err) {
    return next(err);
  }
}

export async function rejectShiftTransfer(req, res, next) {
  try {
    const transfer = await StudentShiftTransfer.findOne({ _id: req.params.id, deletedAt: null });
    if (!transfer) return sendError(res, 'Transfer record not found', 404);
    if (transfer.status !== 'pending') return sendError(res, `Transfer is already ${transfer.status}`, 400);

    transfer.status = 'rejected';
    if (req.body.notes) transfer.notes = String(req.body.notes).trim();
    transfer.processedBy = req.user?.id || null;
    transfer.processedAt = new Date();
    transfer.updatedBy = req.user?.id || null;
    await transfer.save();

    await logAudit(req, 'REJECT_SHIFT_TRANSFER', 'studentShiftTransfer', transfer._id, { transferCode: transfer.transferCode });
    return sendSuccess(res, transfer, 'Shift transfer request rejected');
  } catch (err) {
    return next(err);
  }
}

export async function deleteShiftTransfer(req, res, next) {
  try {
    const transfer = await StudentShiftTransfer.findOne({ _id: req.params.id, deletedAt: null });
    if (!transfer) return sendError(res, 'Transfer record not found', 404);
    if (transfer.status === 'completed') return sendError(res, 'Cannot delete a completed transfer record', 400);
    transfer.deletedAt = new Date();
    await transfer.save();
    return sendSuccess(res, null, 'Transfer request deleted');
  } catch (err) {
    return next(err);
  }
}
