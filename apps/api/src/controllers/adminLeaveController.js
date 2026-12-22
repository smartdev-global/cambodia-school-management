import mongoose from 'mongoose';
import {
  LeaveRequest,
  Student,
  TeacherStaff,
  StudentAttendance,
  TeacherAttendance,
} from '../models/index.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { logAudit } from '../middlewares/audit.js';

function isValidObjectId(id) {
  return Boolean(id) && mongoose.Types.ObjectId.isValid(String(id));
}

export function expandDateRange(startDate, endDate) {
  const out = [];
  const start = new Date(`${String(startDate).slice(0, 10)}T00:00:00Z`);
  const end = new Date(`${String(endDate).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return out;
  const maxDays = 60;
  let cur = start;
  while (cur <= end && out.length < maxDays) {
    out.push(cur.toISOString().slice(0, 10));
    cur = new Date(cur.getTime() + 86400000);
  }
  return out;
}

function todayCambodia() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Phnom_Penh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export async function listLeaveRequests(req, res, next) {
  try {
    const filter = { deletedAt: null };
    if (req.query.branchId && isValidObjectId(req.query.branchId)) {
      filter.branchId = req.query.branchId;
    }
    if (req.query.status && ['pending', 'approved', 'rejected'].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.personType && ['student', 'teacher'].includes(req.query.personType)) {
      filter.personType = req.query.personType;
    }

    const items = await LeaveRequest.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .populate({ path: 'studentId', select: 'studentCode fullNameEn fullNameKm gradeLevel branchId' })
      .populate({ path: 'teacherId', select: 'staffCode fullName position department branchId' })
      .populate({ path: 'reviewedBy', select: 'fullName email' })
      .lean();

    const today = todayCambodia();
    const summary = {
      pending: items.filter((i) => i.status === 'pending').length,
      approved: items.filter((i) => i.status === 'approved').length,
      rejected: items.filter((i) => i.status === 'rejected').length,
      onLeaveToday: items.filter(
        (i) => i.status === 'approved' && i.startDate <= today && i.endDate >= today
      ).length,
    };

    return sendSuccess(res, { items, summary });
  } catch (err) {
    return next(err);
  }
}

export async function createLeaveRequest(req, res, next) {
  try {
    const {
      personType,
      studentId = null,
      teacherId = null,
      leaveType = 'sick',
      startDate,
      endDate,
      reason = '',
    } = req.body;

    if (!['student', 'teacher'].includes(personType)) {
      return sendError(res, 'personType must be student or teacher', 400);
    }
    const dates = expandDateRange(startDate, endDate || startDate);
    if (dates.length === 0) {
      return sendError(res, 'Please select a valid start and end date', 400);
    }
    if (!String(reason).trim()) {
      return sendError(res, 'Please enter a reason for the leave request', 400);
    }

    let branchId = null;
    let validStudentId = null;
    let validTeacherId = null;

    if (personType === 'student') {
      if (!isValidObjectId(studentId)) return sendError(res, 'Please select a valid student', 400);
      const st = await Student.findOne({ _id: studentId, deletedAt: null }).lean();
      if (!st) return sendError(res, 'Student not found', 404);
      validStudentId = st._id;
      branchId = st.branchId || null;
    } else {
      if (!isValidObjectId(teacherId)) return sendError(res, 'Please select a valid teacher/staff member', 400);
      const tc = await TeacherStaff.findOne({ _id: teacherId, deletedAt: null }).lean();
      if (!tc) return sendError(res, 'Teacher/staff member not found', 404);
      validTeacherId = tc._id;
      branchId = tc.branchId || null;
    }

    const doc = await LeaveRequest.create({
      personType,
      studentId: validStudentId,
      teacherId: validTeacherId,
      branchId,
      leaveType,
      startDate: dates[0],
      endDate: dates[dates.length - 1],
      daysCount: dates.length,
      reason: String(reason).trim(),
      status: 'pending',
      createdBy: req.user?.id || null,
    });

    await logAudit(req, 'CREATE_LEAVE_REQUEST', 'leaveRequest', doc._id, {
      personType,
      daysCount: dates.length,
      startDate: doc.startDate,
      endDate: doc.endDate,
    });
    return sendSuccess(res, doc, 'Leave request submitted', 201);
  } catch (err) {
    return next(err);
  }
}

export async function approveLeaveRequest(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return sendError(res, 'Invalid leave request ID', 400);
    const reqDoc = await LeaveRequest.findOne({ _id: id, deletedAt: null });
    if (!reqDoc) return sendError(res, 'Leave request not found', 404);

    reqDoc.status = 'approved';
    reqDoc.reviewedBy = req.user?.id || null;
    reqDoc.reviewedAt = new Date();
    reqDoc.reviewNote = String(req.body?.reviewNote || '').trim();
    await reqDoc.save();

    // Auto-sync attendance records for every date in [startDate, endDate]
    const dates = expandDateRange(reqDoc.startDate, reqDoc.endDate);
    if (reqDoc.personType === 'student' && reqDoc.studentId) {
      const st = await Student.findOne({ _id: reqDoc.studentId, deletedAt: null }).lean();
      if (st && dates.length > 0) {
        await StudentAttendance.bulkWrite(
          dates.map((d) => ({
            updateOne: {
              filter: {
                studentId: st._id,
                date: d,
                classroomId: st.classroomId || null,
                subjectId: st.subjectIds?.[0] || null,
              },
              update: {
                $set: {
                  branchId: st.branchId || null,
                  academicYearId: st.academicYearId || null,
                  shiftId: st.shiftId || null,
                  status: 'excused',
                  source: 'manual',
                  note: `Approved ${reqDoc.leaveType} leave: ${reqDoc.reason}`,
                  deletedAt: null,
                },
              },
              upsert: true,
            },
          }))
        );
      }
    } else if (reqDoc.personType === 'teacher' && reqDoc.teacherId) {
      const tc = await TeacherStaff.findOne({ _id: reqDoc.teacherId, deletedAt: null }).lean();
      if (tc && dates.length > 0) {
        await TeacherAttendance.bulkWrite(
          dates.map((d) => ({
            updateOne: {
              filter: { teacherId: tc._id, date: d },
              update: {
                $set: {
                  branchId: tc.branchId || null,
                  status: 'leave',
                  source: 'manual',
                  note: `Approved ${reqDoc.leaveType} leave: ${reqDoc.reason}`,
                  markedBy: req.user?.id || null,
                  deletedAt: null,
                },
              },
              upsert: true,
            },
          }))
        );
      }
    }

    await logAudit(req, 'APPROVE_LEAVE_REQUEST', 'leaveRequest', reqDoc._id, {
      syncedDays: dates.length,
      personType: reqDoc.personType,
    });
    return sendSuccess(res, reqDoc, `Leave approved & synced to attendance (${dates.length} day(s))`);
  } catch (err) {
    return next(err);
  }
}

export async function rejectLeaveRequest(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return sendError(res, 'Invalid leave request ID', 400);
    const reqDoc = await LeaveRequest.findOne({ _id: id, deletedAt: null });
    if (!reqDoc) return sendError(res, 'Leave request not found', 404);

    reqDoc.status = 'rejected';
    reqDoc.reviewedBy = req.user?.id || null;
    reqDoc.reviewedAt = new Date();
    reqDoc.reviewNote = String(req.body?.reviewNote || '').trim();
    await reqDoc.save();

    await logAudit(req, 'REJECT_LEAVE_REQUEST', 'leaveRequest', reqDoc._id, {});
    return sendSuccess(res, reqDoc, 'Leave request rejected');
  } catch (err) {
    return next(err);
  }
}

export async function deleteLeaveRequest(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return sendError(res, 'Invalid leave request ID', 400);
    const deleted = await LeaveRequest.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { new: true }
    );
    if (!deleted) return sendError(res, 'Leave request not found', 404);
    await logAudit(req, 'DELETE_LEAVE_REQUEST', 'leaveRequest', id, {});
    return sendSuccess(res, null, 'Leave request deleted');
  } catch (err) {
    return next(err);
  }
}
