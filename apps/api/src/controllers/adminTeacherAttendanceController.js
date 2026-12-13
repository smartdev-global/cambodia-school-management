import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  TeacherAttendance,
  StudentAttendance,
  TeacherStaff,
  Student,
  SchoolBranch,
} from '../models/index.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { logAudit } from '../middlewares/audit.js';

function isValidObjectId(id) {
  return Boolean(id) && mongoose.Types.ObjectId.isValid(String(id));
}

function parseGpsCoords(raw = '') {
  const parts = String(raw || '').split(',').map((s) => Number(s.trim()));
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return null;
  if (Math.abs(parts[0]) > 90 || Math.abs(parts[1]) > 180) return null;
  return { lat: parts[0], lng: parts[1] };
}

/**
 * Haversine great-circle distance in meters between two GPS coordinates.
 */
export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function nowTimeCambodia() {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Phnom_Penh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
    return parts;
  } catch {
    return new Date().toTimeString().slice(0, 5);
  }
}

function todayCambodia() {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Phnom_Penh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return fmt.format(new Date()); // YYYY-MM-DD
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/* ===================================
 * 1. ADMIN TEACHER ATTENDANCE
 * =================================== */
export async function getTeacherAttendanceSheet(req, res, next) {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || ''))
      ? String(req.query.date)
      : todayCambodia();
    const teacherFilter = { deletedAt: null };
    if (req.query.branchId && isValidObjectId(req.query.branchId)) {
      teacherFilter.branchId = req.query.branchId;
    }

    const teachers = await TeacherStaff.find(teacherFilter)
      .sort({ displayOrder: 1, 'fullName.en': 1 })
      .populate({ path: 'branchId', match: { deletedAt: null }, select: 'code name' })
      .lean();

    const attRows = await TeacherAttendance.find({
      deletedAt: null,
      date,
      teacherId: { $in: teachers.map((t) => t._id) },
    }).lean();

    const attMap = new Map(attRows.map((a) => [String(a.teacherId), a]));

    const rows = teachers.map((tc) => {
      const att = attMap.get(String(tc._id));
      return {
        teacher: tc,
        status: att?.status || '',
        checkInTime: att?.checkInTime || '',
        checkOutTime: att?.checkOutTime || '',
        source: att?.source || 'manual',
        checkInDistanceM: att?.checkInDistanceM ?? null,
        note: att?.note || '',
        attendanceId: att?._id || null,
      };
    });

    return sendSuccess(res, { date, rows });
  } catch (err) {
    return next(err);
  }
}

export async function saveBulkTeacherAttendance(req, res, next) {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.date || ''))
      ? String(req.body.date)
      : todayCambodia();
    const entries = Array.isArray(req.body.entries) ? req.body.entries : [];
    if (entries.length === 0) return sendError(res, 'No attendance entries provided', 400);

    const allowed = new Set(['present', 'absent', 'late', 'excused', 'leave']);
    let savedCount = 0;

    for (const entry of entries) {
      if (!isValidObjectId(entry.teacherId) || !allowed.has(entry.status)) continue;
      await TeacherAttendance.findOneAndUpdate(
        { teacherId: entry.teacherId, date, deletedAt: null },
        {
          $set: {
            branchId: entry.branchId && isValidObjectId(entry.branchId) ? entry.branchId : null,
            status: entry.status,
            checkInTime: String(entry.checkInTime || '').trim(),
            checkOutTime: String(entry.checkOutTime || '').trim(),
            note: String(entry.note || '').trim(),
            updatedBy: req.user?.id || null,
          },
          $setOnInsert: {
            source: 'manual',
            createdBy: req.user?.id || null,
          },
        },
        { upsert: true, new: true }
      );
      savedCount += 1;
    }

    await logAudit(req, 'BULK_TEACHER_ATTENDANCE', 'teacherAttendance', null, { date, savedCount });
    return sendSuccess(res, { savedCount }, `Saved attendance for ${savedCount} teacher(s)`);
  } catch (err) {
    return next(err);
  }
}

export async function getTeacherAttendanceReport(req, res, next) {
  try {
    const month = /^\d{4}-\d{2}$/.test(String(req.query.month || ''))
      ? String(req.query.month)
      : todayCambodia().slice(0, 7);

    const teacherFilter = { deletedAt: null };
    if (req.query.branchId && isValidObjectId(req.query.branchId)) {
      teacherFilter.branchId = req.query.branchId;
    }
    const teachers = await TeacherStaff.find(teacherFilter)
      .select('staffCode fullName position department branchId')
      .populate({ path: 'branchId', match: { deletedAt: null }, select: 'code name' })
      .lean();

    const agg = await TeacherAttendance.aggregate([
      {
        $match: {
          deletedAt: null,
          date: { $regex: `^${month}-` },
          teacherId: { $in: teachers.map((t) => t._id) },
        },
      },
      {
        $group: {
          _id: '$teacherId',
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          leave: { $sum: { $cond: [{ $in: ['$status', ['leave', 'excused']] }, 1, 0] } },
          qrScans: { $sum: { $cond: [{ $eq: ['$source', 'qr_gps'] }, 1, 0] } },
        },
      },
    ]);

    const aggMap = new Map(agg.map((a) => [String(a._id), a]));
    const rows = teachers.map((tc) => {
      const s = aggMap.get(String(tc._id)) || { total: 0, present: 0, late: 0, absent: 0, leave: 0, qrScans: 0 };
      const rate = s.total > 0 ? Math.round(((s.present + s.late) / s.total) * 100) : 0;
      return { teacher: tc, ...s, rate };
    });

    return sendSuccess(res, { month, rows });
  } catch (err) {
    return next(err);
  }
}

/* ===================================
 * 2. BRANCH QR POSTER & GEOFENCE
 * =================================== */
export async function getOrUpdateBranchQrPoster(req, res, next) {
  try {
    const branch = await SchoolBranch.findOne({ _id: req.params.id, deletedAt: null });
    if (!branch) return sendError(res, 'Branch not found', 404);

    if (!branch.qrToken || req.body?.regenerate === true) {
      branch.qrToken = crypto.randomBytes(12).toString('hex');
    }
    if (req.body?.gpsRadiusMeters !== undefined) {
      const rad = Math.min(2000, Math.max(20, Number(req.body.gpsRadiusMeters) || 150));
      branch.gpsRadiusMeters = rad;
    }
    branch.updatedBy = req.user?.id || null;
    await branch.save();

    await logAudit(req, 'UPDATE_BRANCH_QR', 'schoolBranch', branch._id, {
      gpsRadiusMeters: branch.gpsRadiusMeters,
      regenerated: Boolean(req.body?.regenerate),
    });

    return sendSuccess(res, {
      _id: branch._id,
      code: branch.code,
      name: branch.name,
      address: branch.address,
      logoUrl: branch.logoUrl,
      gpsCoords: branch.cambodiaAddress?.gpsCoords || '',
      gpsRadiusMeters: branch.gpsRadiusMeters || 150,
      qrToken: branch.qrToken,
    });
  } catch (err) {
    return next(err);
  }
}

/* ===================================
 * 3. PUBLIC GPS-VERIFIED QR SCAN
 * =================================== */
export async function getPublicQrBranchInfo(req, res, next) {
  try {
    const { branch: branchId, token } = req.query;
    if (!isValidObjectId(branchId) || !token) {
      return sendError(res, 'Invalid QR code parameters', 400);
    }
    const branch = await SchoolBranch.findOne({ _id: branchId, deletedAt: null, isActive: true })
      .select('code name address logoUrl qrToken gpsRadiusMeters cambodiaAddress.gpsCoords')
      .lean();
    if (!branch || !branch.qrToken || branch.qrToken !== String(token)) {
      return sendError(res, 'This QR code is invalid or expired. Please scan the latest poster at your school.', 403);
    }
    return sendSuccess(res, {
      _id: branch._id,
      code: branch.code,
      name: branch.name,
      address: branch.address,
      logoUrl: branch.logoUrl,
      gpsRadiusMeters: branch.gpsRadiusMeters || 150,
      hasGpsConfigured: Boolean(parseGpsCoords(branch.cambodiaAddress?.gpsCoords)),
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitPublicQrAttendanceScan(req, res, next) {
  try {
    const { branchId, token, role, memberCode, lat, lng } = req.body;
    if (!isValidObjectId(branchId) || !token) {
      return sendError(res, 'Invalid QR code. Please scan the branch wall poster again.', 400);
    }
    if (role !== 'teacher' && role !== 'student') {
      return sendError(res, 'Please select Teacher or Student', 400);
    }
    const cleanCode = String(memberCode || '').trim().toUpperCase();
    if (!cleanCode) {
      return sendError(res, 'Please enter your Staff Code or Student Code', 400);
    }

    const branch = await SchoolBranch.findOne({ _id: branchId, deletedAt: null, isActive: true }).lean();
    if (!branch || !branch.qrToken || branch.qrToken !== String(token)) {
      return sendError(res, 'Invalid or expired branch QR code.', 403);
    }

    // GPS Geofence Verification
    const branchCoords = parseGpsCoords(branch.cambodiaAddress?.gpsCoords);
    const allowedRadius = Number(branch.gpsRadiusMeters) || 150;
    let distanceM = null;
    const userLat = Number(lat);
    const userLng = Number(lng);
    const hasUserGps = Number.isFinite(userLat) && Number.isFinite(userLng);

    if (branchCoords) {
      if (!hasUserGps) {
        return sendError(res, 'Location permission is required to verify you are at school. Please allow GPS access and try again.', 403);
      }
      distanceM = haversineDistanceMeters(userLat, userLng, branchCoords.lat, branchCoords.lng);
      if (distanceM > allowedRadius) {
        return sendError(
          res,
          `Wrong location! You are ${distanceM}m away from ${branch.name?.en || branch.code} (allowed radius: ${allowedRadius}m).`,
          403
        );
      }
    }

    const today = todayCambodia();
    const nowTime = nowTimeCambodia();
    const gpsString = hasUserGps ? `${userLat.toFixed(6)},${userLng.toFixed(6)}` : '';

    if (role === 'teacher') {
      const teacher = await TeacherStaff.findOne({
        deletedAt: null,
        staffCode: { $regex: `^${cleanCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      }).lean();

      if (!teacher) {
        return sendError(res, `Teacher ID "${cleanCode}" not found.`, 404);
      }
      if (teacher.branchId && String(teacher.branchId) !== String(branch._id)) {
        return sendError(
          res,
          `Wrong branch! Your Teacher ID is assigned to a different branch, not ${branch.name?.en || branch.code}.`,
          403
        );
      }

      const existing = await TeacherAttendance.findOne({ teacherId: teacher._id, date: today, deletedAt: null });
      let action = 'check_in';
      if (!existing) {
        await TeacherAttendance.create({
          teacherId: teacher._id,
          branchId: branch._id,
          date: today,
          status: 'present',
          checkInTime: nowTime,
          source: 'qr_gps',
          checkInGps: gpsString,
          checkInDistanceM: distanceM,
        });
      } else {
        action = 'check_out';
        existing.checkOutTime = nowTime;
        existing.source = 'qr_gps';
        await existing.save();
      }

      return sendSuccess(res, {
        role: 'teacher',
        action,
        memberName: teacher.fullName?.en || teacher.staffCode,
        memberCode: teacher.staffCode,
        branchName: branch.name?.en || branch.code,
        date: today,
        time: nowTime,
        distanceM,
      }, action === 'check_in' ? 'Checked in successfully!' : 'Checked out successfully!');
    }

    // Student QR Attendance
    const student = await Student.findOne({
      deletedAt: null,
      studentCode: { $regex: `^${cleanCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    }).lean();

    if (!student) {
      return sendError(res, `Student ID "${cleanCode}" not found.`, 404);
    }
    if (student.branchId && String(student.branchId) !== String(branch._id)) {
      return sendError(
        res,
        `Wrong branch! Your Student ID belongs to a different branch, not ${branch.name?.en || branch.code}.`,
        403
      );
    }

    await StudentAttendance.findOneAndUpdate(
      {
        studentId: student._id,
        date: today,
        classroomId: student.classroomId || null,
        subjectId: student.subjectIds?.[0] || null,
      },
      {
        $set: {
          branchId: branch._id,
          academicYearId: student.academicYearId || null,
          shiftId: student.shiftId || null,
          status: 'present',
          note: distanceM !== null ? `QR+GPS (${distanceM}m) at ${nowTime}` : `QR scan at ${nowTime}`,
          deletedAt: null,
        },
      },
      { upsert: true, new: true }
    );

    return sendSuccess(res, {
      role: 'student',
      action: 'check_in',
      memberName: student.fullNameEn || student.studentCode,
      memberCode: student.studentCode,
      branchName: branch.name?.en || branch.code,
      date: today,
      time: nowTime,
      distanceM,
    }, 'Student attendance recorded!');
  } catch (err) {
    return next(err);
  }
}
