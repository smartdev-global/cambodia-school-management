import mongoose from 'mongoose';
import {
  StudentFaceBiometric,
  StudentAttendance,
  TeacherFaceBiometric,
  TeacherAttendance,
  TeacherStaff,
  SchoolBranch,
  ParentNotificationLog,
  Student,
} from '../models/index.js';
import {
  encryptDescriptor,
  decryptDescriptor,
  euclideanDistance,
  averageDescriptors,
} from '../utils/biometricCrypto.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { logAudit } from '../middlewares/audit.js';

const DEFAULT_MATCH_THRESHOLD = 0.48;
const DEFAULT_GRACE_MINUTES = 15;
const DEFAULT_CHECKOUT_COOLDOWN_MINUTES = 5;

function isValidObjectId(id) {
  return Boolean(id) && mongoose.Types.ObjectId.isValid(String(id));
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

function nowTimeCambodia() {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Phnom_Penh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return new Date().toTimeString().slice(0, 5);
  }
}

function toMinutes(hhmm = '') {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

async function dispatchParentNotification({ student, branchId, eventType, message, req }) {
  const recipient = student.guardianPhone || student.guardianName || 'Parent';
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN;
  const telegramChatId = process.env.TELEGRAM_CHAT_ID;
  let channel = 'in_app';
  let status = 'logged';
  let error = '';

  if (telegramToken && telegramChatId) {
    channel = 'telegram';
    try {
      const resp = await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000),
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: message,
        }),
      });
      status = resp.ok ? 'sent' : 'failed';
      if (!resp.ok) error = `Telegram HTTP ${resp.status}`;
    } catch (err) {
      status = 'failed';
      error = err.message || 'Telegram dispatch failed';
    }
  }

  return ParentNotificationLog.create({
    studentId: student._id,
    branchId: branchId || student.branchId || null,
    eventType,
    channel,
    recipient,
    message,
    status,
    sentAt: new Date(),
    error,
    createdBy: req?.user?.id || null,
  });
}

/* ===================================
 * 1. ENROLL & MANAGE FACE BIOMETRICS
 * =================================== */
export async function listEnrolledFaces(req, res, next) {
  try {
    const filter = { deletedAt: null, isActive: true };
    if (req.query.branchId && isValidObjectId(req.query.branchId)) {
      filter.branchId = req.query.branchId;
    }
    const items = await StudentFaceBiometric.find(filter)
      .select('-descriptorEncrypted') // NEVER expose encrypted vectors in list APIs
      .sort({ updatedAt: -1 })
      .populate({ path: 'studentId', match: { deletedAt: null }, select: 'studentCode fullNameEn fullNameKm gradeLevel photoUrl branchId' })
      .lean();
    return sendSuccess(res, items.filter((i) => i.studentId));
  } catch (err) {
    return next(err);
  }
}

export async function enrollStudentFace(req, res, next) {
  try {
    const { studentId, descriptors, consentAccepted, consentGuardianName = '' } = req.body;
    if (!isValidObjectId(studentId)) return sendError(res, 'Please select a valid student', 400);
    if (!consentAccepted) return sendError(res, 'Guardian biometric consent is required before enrolling a face', 400);
    if (!Array.isArray(descriptors) || descriptors.length === 0) {
      return sendError(res, 'Please capture at least one face sample', 400);
    }

    const student = await Student.findOne({ _id: studentId, deletedAt: null }).lean();
    if (!student) return sendError(res, 'Student not found', 404);

    const averaged = averageDescriptors(descriptors);
    const descriptorEncrypted = encryptDescriptor(averaged);

    const record = await StudentFaceBiometric.findOneAndUpdate(
      { studentId: student._id },
      {
        $set: {
          branchId: student.branchId || null,
          descriptorEncrypted,
          sampleCount: descriptors.length,
          consentGivenAt: new Date(),
          consentGuardianName: String(consentGuardianName || student.guardianName || '').trim(),
          isActive: true,
          deletedAt: null,
          updatedBy: req.user?.id || null,
        },
        $setOnInsert: {
          createdBy: req.user?.id || null,
        },
      },
      { upsert: true, new: true }
    )
      .select('-descriptorEncrypted')
      .lean();

    await logAudit(req, 'ENROLL_FACE_BIOMETRIC', 'studentFaceBiometric', record._id, {
      studentCode: student.studentCode,
      sampleCount: descriptors.length,
    });
    return sendSuccess(res, record, `Face enrolled securely for ${student.fullNameEn}`, 201);
  } catch (err) {
    return next(err);
  }
}

export async function deleteStudentFace(req, res, next) {
  try {
    const { studentId } = req.params;
    if (!isValidObjectId(studentId)) return sendError(res, 'Invalid student ID', 400);
    await StudentFaceBiometric.deleteOne({ studentId });
    await logAudit(req, 'DELETE_FACE_BIOMETRIC', 'studentFaceBiometric', null, { studentId });
    return sendSuccess(res, null, 'Biometric face data permanently deleted');
  } catch (err) {
    return next(err);
  }
}

/* ===================================
 * 2. REAL-TIME FACE SCAN CHECK-IN/OUT
 * =================================== */
export async function scanFaceAttendance(req, res, next) {
  try {
    const {
      descriptor,
      branchId = '',
      threshold = DEFAULT_MATCH_THRESHOLD,
      mode = 'auto',
    } = req.body;
    const scanMode = ['check_in', 'check_out', 'auto'].includes(mode) ? mode : 'auto';
    if (!Array.isArray(descriptor) || descriptor.length !== 128) {
      return sendError(res, 'Invalid face descriptor (expected 128 values)', 400);
    }

    const bioFilter = { deletedAt: null, isActive: true };
    if (branchId && isValidObjectId(branchId)) bioFilter.branchId = branchId;

    const enrolled = await StudentFaceBiometric.find(bioFilter)
      .populate({
        path: 'studentId',
        match: { deletedAt: null },
        select: 'studentCode fullNameEn fullNameKm gradeLevel guardianName guardianPhone branchId academicYearId classroomId shiftId subjectIds photoUrl',
        populate: { path: 'shiftId', match: { deletedAt: null }, select: 'code name startTime endTime' },
      })
      .lean();

    let bestMatch = null;
    let bestDist = Infinity;
    const safeThreshold = Math.min(0.65, Math.max(0.3, Number(threshold) || DEFAULT_MATCH_THRESHOLD));

    for (const bio of enrolled) {
      if (!bio.studentId) continue;
      let storedVec;
      try {
        storedVec = decryptDescriptor(bio.descriptorEncrypted);
      } catch {
        continue;
      }
      const dist = euclideanDistance(descriptor, storedVec);
      if (dist < bestDist) {
        bestDist = dist;
        bestMatch = bio.studentId;
      }
    }

    if (!bestMatch || bestDist > safeThreshold) {
      return sendError(res, 'Face not recognized. Please look straight at the camera or use manual check-in.', 404);
    }

    const confidence = Math.max(0, Math.min(100, Math.round((1 - bestDist) * 100)));
    const today = todayCambodia();
    const nowTime = nowTimeCambodia();
    const nowMin = toMinutes(nowTime);

    // Check existing record today
    const existing = await StudentAttendance.findOne({
      studentId: bestMatch._id,
      date: today,
      deletedAt: null,
    });

    // Explicit CHECK-OUT mode (bypasses 5-min auto cooldown)
    if (scanMode === 'check_out') {
      if (existing && existing.checkOutTime) {
        return sendSuccess(res, {
          action: 'completed_day',
          student: bestMatch,
          date: today,
          time: existing.checkOutTime,
          status: existing.status,
          confidence,
        }, `${bestMatch.fullNameEn} already checked out at ${existing.checkOutTime}`);
      }

      if (existing) {
        existing.checkOutTime = nowTime;
        existing.source = 'face_ai';
        existing.matchConfidence = confidence;
        existing.note = `${existing.note ? `${existing.note} • ` : ''}Checked OUT at ${nowTime}`;
        await existing.save();
      } else {
        await StudentAttendance.findOneAndUpdate(
          {
            studentId: bestMatch._id,
            date: today,
            classroomId: bestMatch.classroomId || null,
            subjectId: bestMatch.subjectIds?.[0] || null,
          },
          {
            $set: {
              branchId: bestMatch.branchId || null,
              academicYearId: bestMatch.academicYearId || null,
              shiftId: bestMatch.shiftId?._id || bestMatch.shiftId || null,
              status: 'present',
              checkOutTime: nowTime,
              source: 'face_ai',
              matchConfidence: confidence,
              note: `AI Face Check-Out (${confidence}%) at ${nowTime}`,
              deletedAt: null,
            },
          },
          { upsert: true, new: true }
        );
      }

      await dispatchParentNotification({
        student: bestMatch,
        branchId: bestMatch.branchId,
        eventType: 'check_out',
        message: `[Attendance] ${bestMatch.fullNameEn} (${bestMatch.studentCode}) checked OUT at ${nowTime} on ${today}.`,
        req,
      });

      return sendSuccess(res, {
        action: 'check_out',
        student: bestMatch,
        date: today,
        time: nowTime,
        status: existing?.status || 'present',
        confidence,
      }, `${bestMatch.fullNameEn} checked out at ${nowTime}`);
    }

    // Explicit CHECK-IN mode or AUTO mode
    if (existing && existing.checkInTime) {
      if (scanMode === 'check_in') {
        return sendSuccess(res, {
          action: 'already_checked_in',
          student: bestMatch,
          date: today,
          time: existing.checkInTime,
          status: existing.status,
          confidence,
        }, `${bestMatch.fullNameEn} already checked in at ${existing.checkInTime}`);
      }

      const inMin = toMinutes(existing.checkInTime);
      const elapsed = inMin !== null && nowMin !== null ? nowMin - inMin : 999;

      if (elapsed >= 0 && elapsed < DEFAULT_CHECKOUT_COOLDOWN_MINUTES) {
        return sendSuccess(res, {
          action: 'already_checked_in',
          student: bestMatch,
          date: today,
          time: existing.checkInTime,
          status: existing.status,
          confidence,
        }, `${bestMatch.fullNameEn} already checked in at ${existing.checkInTime}`);
      }

      if (!existing.checkOutTime) {
        existing.checkOutTime = nowTime;
        existing.source = 'face_ai';
        existing.matchConfidence = confidence;
        await existing.save();

        await dispatchParentNotification({
          student: bestMatch,
          branchId: bestMatch.branchId,
          eventType: 'check_out',
          message: `[Attendance] ${bestMatch.fullNameEn} (${bestMatch.studentCode}) checked OUT at ${nowTime} on ${today}.`,
          req,
        });

        return sendSuccess(res, {
          action: 'check_out',
          student: bestMatch,
          date: today,
          time: nowTime,
          status: existing.status,
          confidence,
        }, `${bestMatch.fullNameEn} checked out at ${nowTime}`);
      }

      return sendSuccess(res, {
        action: 'completed_day',
        student: bestMatch,
        date: today,
        time: existing.checkOutTime,
        status: existing.status,
        confidence,
      }, `${bestMatch.fullNameEn} already completed Check-In & Check-Out today`);
    }

    // Determine Present vs Late using StudyShift.startTime + grace period
    const shiftStartMin = toMinutes(bestMatch.shiftId?.startTime);
    const isLate =
      shiftStartMin !== null &&
      nowMin !== null &&
      nowMin > shiftStartMin + DEFAULT_GRACE_MINUTES;
    const status = isLate ? 'late' : 'present';

    await StudentAttendance.findOneAndUpdate(
      {
        studentId: bestMatch._id,
        date: today,
        classroomId: bestMatch.classroomId || null,
        subjectId: bestMatch.subjectIds?.[0] || null,
      },
      {
        $set: {
          branchId: bestMatch.branchId || null,
          academicYearId: bestMatch.academicYearId || null,
          shiftId: bestMatch.shiftId?._id || bestMatch.shiftId || null,
          status,
          checkInTime: nowTime,
          source: 'face_ai',
          matchConfidence: confidence,
          note: `AI Face (${confidence}%)${isLate ? ' • Late' : ''} at ${nowTime}`,
          deletedAt: null,
        },
      },
      { upsert: true, new: true }
    );

    await dispatchParentNotification({
      student: bestMatch,
      branchId: bestMatch.branchId,
      eventType: isLate ? 'late' : 'check_in',
      message: isLate
        ? `[Late Alert] ${bestMatch.fullNameEn} (${bestMatch.studentCode}) arrived LATE at ${nowTime} on ${today}.`
        : `[Attendance] ${bestMatch.fullNameEn} (${bestMatch.studentCode}) checked IN at ${nowTime} on ${today}.`,
      req,
    });

    return sendSuccess(res, {
      action: 'check_in',
      student: bestMatch,
      date: today,
      time: nowTime,
      status,
      confidence,
    }, isLate
      ? `${bestMatch.fullNameEn} checked in LATE (${nowTime})`
      : `${bestMatch.fullNameEn} checked in on time (${nowTime})`);
  } catch (err) {
    return next(err);
  }
}

/* ===================================
 * 3. ANALYTICS & ABSENT ALERTS
 * =================================== */
export async function getFaceAttendanceAnalytics(req, res, next) {
  try {
    const today = todayCambodia();
    const branchId = req.query.branchId && isValidObjectId(req.query.branchId)
      ? new mongoose.Types.ObjectId(req.query.branchId)
      : null;

    const studentFilter = { deletedAt: null, enrollmentStatus: 'active' };
    const attBase = { deletedAt: null };
    const bioFilter = { deletedAt: null, isActive: true };
    const notifFilter = { deletedAt: null };

    if (branchId) {
      studentFilter.branchId = branchId;
      attBase.branchId = branchId;
      bioFilter.branchId = branchId;
      notifFilter.branchId = branchId;
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const [totalStudents, enrolledCount, todayRows, trendAgg, recentNotifications] = await Promise.all([
      Student.countDocuments(studentFilter),
      StudentFaceBiometric.countDocuments(bioFilter),
      StudentAttendance.find({ ...attBase, date: today })
        .sort({ updatedAt: -1 })
        .populate({ path: 'studentId', match: { deletedAt: null }, select: 'studentCode fullNameEn gradeLevel photoUrl' })
        .lean(),
      StudentAttendance.aggregate([
        { $match: { ...attBase, date: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: '$date',
            present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
            late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 7 },
      ]),
      ParentNotificationLog.find(notifFilter)
        .sort({ createdAt: -1 })
        .limit(40)
        .populate({ path: 'studentId', match: { deletedAt: null }, select: 'studentCode fullNameEn' })
        .lean(),
    ]);

    const presentToday = todayRows.filter((r) => r.status === 'present').length;
    const lateToday = todayRows.filter((r) => r.status === 'late').length;
    const absentToday = todayRows.filter((r) => r.status === 'absent').length;
    const checkedOutToday = todayRows.filter((r) => Boolean(r.checkOutTime)).length;
    const unmarkedCount = Math.max(totalStudents - todayRows.length, 0);

    return sendSuccess(res, {
      date: today,
      kpis: {
        totalStudents,
        enrolledCount,
        presentToday,
        lateToday,
        absentToday,
        checkedOutToday,
        unmarkedCount,
      },
      trend: trendAgg.reverse().map((r) => ({ date: r._id, present: r.present, late: r.late, absent: r.absent })),
      todayScans: todayRows.filter((r) => r.studentId).slice(0, 30),
      notifications: recentNotifications.filter((n) => n.studentId),
    });
  } catch (err) {
    return next(err);
  }
}

export async function markUnscannedAbsentAndNotify(req, res, next) {
  try {
    const today = todayCambodia();
    const studentFilter = { deletedAt: null, enrollmentStatus: 'active' };
    if (req.body?.branchId && isValidObjectId(req.body.branchId)) {
      studentFilter.branchId = req.body.branchId;
    }

    const students = await Student.find(studentFilter)
      .select('_id studentCode fullNameEn branchId academicYearId classroomId shiftId subjectIds guardianPhone guardianName')
      .lean();
    const markedToday = await StudentAttendance.find({
      deletedAt: null,
      date: today,
      studentId: { $in: students.map((s) => s._id) },
    })
      .select('studentId')
      .lean();
    const markedSet = new Set(markedToday.map((m) => String(m.studentId)));

    const unscanned = students.filter((st) => !markedSet.has(String(st._id)));
    if (unscanned.length > 0) {
      await StudentAttendance.insertMany(
        unscanned.map((st) => ({
          studentId: st._id,
          branchId: st.branchId || null,
          academicYearId: st.academicYearId || null,
          classroomId: st.classroomId || null,
          shiftId: st.shiftId || null,
          subjectId: st.subjectIds?.[0] || null,
          date: today,
          status: 'absent',
          source: 'face_ai',
          note: 'Auto-marked absent (no check-in recorded)',
          createdBy: req.user?.id || null,
        })),
        { ordered: false }
      ).catch(() => {});

      const telegramToken = process.env.TELEGRAM_BOT_TOKEN;
      const telegramChatId = process.env.TELEGRAM_CHAT_ID;
      let channel = 'in_app';
      let tgStatus = 'logged';
      let tgError = '';
      if (telegramToken && telegramChatId) {
        channel = 'telegram';
        try {
          const previewNames = unscanned
            .slice(0, 15)
            .map((st) => `• ${st.fullNameEn} (${st.studentCode})`)
            .join('\n');
          const more = unscanned.length > 15 ? `\n...and ${unscanned.length - 15} more` : '';
          const resp = await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(5000),
            body: JSON.stringify({
              chat_id: telegramChatId,
              text: `[Absence Summary — ${today}] ${unscanned.length} student(s) marked absent:\n${previewNames}${more}`,
            }),
          });
          tgStatus = resp.ok ? 'sent' : 'failed';
          if (!resp.ok) tgError = `Telegram HTTP ${resp.status}`;
        } catch (err) {
          tgStatus = 'failed';
          tgError = err.message || 'Telegram dispatch failed';
        }
      }

      const now = new Date();
      await ParentNotificationLog.insertMany(
        unscanned.map((st) => ({
          studentId: st._id,
          branchId: st.branchId || null,
          eventType: 'absent',
          channel,
          recipient: st.guardianPhone || st.guardianName || 'Parent',
          message: `[Absence Alert] ${st.fullNameEn} (${st.studentCode}) has not checked in on ${today}.`,
          status: tgStatus,
          sentAt: now,
          error: tgError,
          createdBy: req.user?.id || null,
        }))
      );
    }
    const absentCount = unscanned.length;

    await logAudit(req, 'NOTIFY_ABSENT_PARENTS', 'studentAttendance', null, { date: today, absentCount });
    return sendSuccess(res, { absentCount }, `Marked ${absentCount} student(s) absent & logged parent alerts`);
  } catch (err) {
    return next(err);
  }
}

/* ===================================
 * 4. TEACHER / STAFF FACE ATTENDANCE
 * =================================== */
const DEFAULT_TEACHER_START_MINUTES = 7 * 60 + 30; // 07:30

export async function listEnrolledTeacherFaces(req, res, next) {
  try {
    const filter = { deletedAt: null, isActive: true };
    if (req.query.branchId && isValidObjectId(req.query.branchId)) {
      filter.branchId = req.query.branchId;
    }
    const items = await TeacherFaceBiometric.find(filter)
      .select('-descriptorEncrypted')
      .sort({ updatedAt: -1 })
      .limit(500)
      .populate({
        path: 'teacherId',
        match: { deletedAt: null },
        select: 'staffCode fullName position department photoUrl branchId',
      })
      .lean();
    return sendSuccess(res, items.filter((i) => i.teacherId));
  } catch (err) {
    return next(err);
  }
}

export async function enrollTeacherFace(req, res, next) {
  try {
    const { teacherId, descriptors, consentAccepted } = req.body;
    if (!isValidObjectId(teacherId)) return sendError(res, 'Please select a valid teacher/staff member', 400);
    if (!consentAccepted) return sendError(res, 'Staff biometric consent is required before enrolling a face', 400);
    if (!Array.isArray(descriptors) || descriptors.length === 0) {
      return sendError(res, 'Please capture at least one face sample', 400);
    }

    const teacher = await TeacherStaff.findOne({ _id: teacherId, deletedAt: null }).lean();
    if (!teacher) return sendError(res, 'Teacher/staff member not found', 404);

    const averaged = averageDescriptors(descriptors);
    const descriptorEncrypted = encryptDescriptor(averaged);
    const displayName = teacher.fullName?.en || teacher.fullName?.km || teacher.staffCode;

    const record = await TeacherFaceBiometric.findOneAndUpdate(
      { teacherId: teacher._id },
      {
        $set: {
          branchId: teacher.branchId || null,
          descriptorEncrypted,
          sampleCount: descriptors.length,
          consentGivenAt: new Date(),
          isActive: true,
          deletedAt: null,
          updatedBy: req.user?.id || null,
        },
        $setOnInsert: {
          createdBy: req.user?.id || null,
        },
      },
      { upsert: true, new: true }
    )
      .select('-descriptorEncrypted')
      .lean();

    await logAudit(req, 'ENROLL_TEACHER_FACE_BIOMETRIC', 'teacherFaceBiometric', record._id, {
      staffCode: teacher.staffCode,
      sampleCount: descriptors.length,
    });
    return sendSuccess(res, record, `Face enrolled securely for ${displayName}`, 201);
  } catch (err) {
    return next(err);
  }
}

export async function deleteTeacherFace(req, res, next) {
  try {
    const { teacherId } = req.params;
    if (!isValidObjectId(teacherId)) return sendError(res, 'Invalid teacher ID', 400);
    await TeacherFaceBiometric.deleteOne({ teacherId });
    await logAudit(req, 'DELETE_TEACHER_FACE_BIOMETRIC', 'teacherFaceBiometric', null, { teacherId });
    return sendSuccess(res, null, 'Teacher biometric face data permanently deleted');
  } catch (err) {
    return next(err);
  }
}

export async function scanTeacherFaceAttendance(req, res, next) {
  try {
    const {
      descriptor,
      branchId = '',
      threshold = DEFAULT_MATCH_THRESHOLD,
      mode = 'auto',
    } = req.body;
    const scanMode = ['check_in', 'check_out', 'auto'].includes(mode) ? mode : 'auto';
    if (!Array.isArray(descriptor) || descriptor.length !== 128) {
      return sendError(res, 'Invalid face descriptor (expected 128 values)', 400);
    }

    const bioFilter = { deletedAt: null, isActive: true };
    if (branchId && isValidObjectId(branchId)) bioFilter.branchId = branchId;

    const enrolled = await TeacherFaceBiometric.find(bioFilter)
      .populate({
        path: 'teacherId',
        match: { deletedAt: null },
        select: 'staffCode fullName position department branchId photoUrl',
      })
      .lean();

    let bestMatch = null;
    let bestDist = Infinity;
    const safeThreshold = Math.min(0.65, Math.max(0.3, Number(threshold) || DEFAULT_MATCH_THRESHOLD));

    for (const bio of enrolled) {
      if (!bio.teacherId) continue;
      let storedVec;
      try {
        storedVec = decryptDescriptor(bio.descriptorEncrypted);
      } catch {
        continue;
      }
      const dist = euclideanDistance(descriptor, storedVec);
      if (dist < bestDist) {
        bestDist = dist;
        bestMatch = bio.teacherId;
      }
    }

    if (!bestMatch || bestDist > safeThreshold) {
      return sendError(res, 'Face not recognized. Please look straight at the camera or use manual check-in.', 404);
    }

    const displayName = bestMatch.fullName?.en || bestMatch.fullName?.km || bestMatch.staffCode;
    const normalizedTeacher = {
      _id: bestMatch._id,
      studentCode: bestMatch.staffCode,
      staffCode: bestMatch.staffCode,
      fullNameEn: bestMatch.fullName?.en || '',
      fullNameKm: bestMatch.fullName?.km || '',
      gradeLevel: bestMatch.position?.en || bestMatch.department || '',
      photoUrl: bestMatch.photoUrl || '',
      branchId: bestMatch.branchId || null,
    };

    const confidence = Math.max(0, Math.min(100, Math.round((1 - bestDist) * 100)));
    const today = todayCambodia();
    const nowTime = nowTimeCambodia();
    const nowMin = toMinutes(nowTime);

    const existing = await TeacherAttendance.findOne({
      teacherId: bestMatch._id,
      date: today,
      deletedAt: null,
    });

    // Explicit CHECK-OUT mode (bypasses cooldown)
    if (scanMode === 'check_out') {
      if (existing && existing.checkOutTime) {
        return sendSuccess(res, {
          action: 'completed_day',
          student: normalizedTeacher,
          teacher: normalizedTeacher,
          date: today,
          time: existing.checkOutTime,
          status: existing.status,
          confidence,
        }, `${displayName} already checked out at ${existing.checkOutTime}`);
      }

      if (existing) {
        existing.checkOutTime = nowTime;
        existing.source = 'face_ai';
        existing.matchConfidence = confidence;
        existing.note = `${existing.note ? `${existing.note} • ` : ''}Checked OUT at ${nowTime}`;
        await existing.save();
      } else {
        await TeacherAttendance.findOneAndUpdate(
          { teacherId: bestMatch._id, date: today },
          {
            $set: {
              branchId: bestMatch.branchId || null,
              status: 'present',
              checkOutTime: nowTime,
              source: 'face_ai',
              matchConfidence: confidence,
              note: `AI Face Check-Out (${confidence}%) at ${nowTime}`,
              markedBy: req.user?.id || null,
              deletedAt: null,
            },
          },
          { upsert: true, new: true }
        );
      }

      return sendSuccess(res, {
        action: 'check_out',
        student: normalizedTeacher,
        teacher: normalizedTeacher,
        date: today,
        time: nowTime,
        status: existing?.status || 'present',
        confidence,
      }, `${displayName} checked out at ${nowTime}`);
    }

    // Explicit CHECK-IN mode or AUTO mode
    if (existing && existing.checkInTime) {
      if (scanMode === 'check_in') {
        return sendSuccess(res, {
          action: 'already_checked_in',
          student: normalizedTeacher,
          teacher: normalizedTeacher,
          date: today,
          time: existing.checkInTime,
          status: existing.status,
          confidence,
        }, `${displayName} already checked in at ${existing.checkInTime}`);
      }

      const inMin = toMinutes(existing.checkInTime);
      const elapsed = inMin !== null && nowMin !== null ? nowMin - inMin : 999;

      if (elapsed >= 0 && elapsed < DEFAULT_CHECKOUT_COOLDOWN_MINUTES) {
        return sendSuccess(res, {
          action: 'already_checked_in',
          student: normalizedTeacher,
          teacher: normalizedTeacher,
          date: today,
          time: existing.checkInTime,
          status: existing.status,
          confidence,
        }, `${displayName} already checked in at ${existing.checkInTime}`);
      }

      if (!existing.checkOutTime) {
        existing.checkOutTime = nowTime;
        existing.source = 'face_ai';
        existing.matchConfidence = confidence;
        await existing.save();

        return sendSuccess(res, {
          action: 'check_out',
          student: normalizedTeacher,
          teacher: normalizedTeacher,
          date: today,
          time: nowTime,
          status: existing.status,
          confidence,
        }, `${displayName} checked out at ${nowTime}`);
      }

      return sendSuccess(res, {
        action: 'completed_day',
        student: normalizedTeacher,
        teacher: normalizedTeacher,
        date: today,
        time: existing.checkOutTime,
        status: existing.status,
        confidence,
      }, `${displayName} already completed Check-In & Check-Out today`);
    }

    let startMin = DEFAULT_TEACHER_START_MINUTES;
    let graceMin = DEFAULT_GRACE_MINUTES;
    if (bestMatch.branchId && isValidObjectId(bestMatch.branchId)) {
      const br = await SchoolBranch.findById(bestMatch.branchId)
        .select('teacherStartTime graceMinutes')
        .lean();
      if (br?.teacherStartTime) {
        const parsed = toMinutes(br.teacherStartTime);
        if (parsed !== null) startMin = parsed;
      }
      if (typeof br?.graceMinutes === 'number' && br.graceMinutes >= 0) {
        graceMin = br.graceMinutes;
      }
    }
    const isLate = nowMin !== null && nowMin > startMin + graceMin;
    const status = isLate ? 'late' : 'present';

    await TeacherAttendance.findOneAndUpdate(
      { teacherId: bestMatch._id, date: today },
      {
        $set: {
          branchId: bestMatch.branchId || null,
          status,
          checkInTime: nowTime,
          source: 'face_ai',
          matchConfidence: confidence,
          note: `AI Face (${confidence}%)${isLate ? ' • Late' : ''} at ${nowTime}`,
          markedBy: req.user?.id || null,
          deletedAt: null,
        },
      },
      { upsert: true, new: true }
    );

    return sendSuccess(res, {
      action: 'check_in',
      student: normalizedTeacher,
      teacher: normalizedTeacher,
      date: today,
      time: nowTime,
      status,
      confidence,
    }, isLate
      ? `${displayName} checked in LATE (${nowTime})`
      : `${displayName} checked in on time (${nowTime})`);
  } catch (err) {
    return next(err);
  }
}

export async function getTeacherFaceAttendanceAnalytics(req, res, next) {
  try {
    const today = todayCambodia();
    const branchId = req.query.branchId && isValidObjectId(req.query.branchId)
      ? new mongoose.Types.ObjectId(req.query.branchId)
      : null;

    const teacherFilter = { deletedAt: null, isActive: true };
    const attBase = { deletedAt: null };
    const bioFilter = { deletedAt: null, isActive: true };

    if (branchId) {
      teacherFilter.branchId = branchId;
      attBase.branchId = branchId;
      bioFilter.branchId = branchId;
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const [totalTeachers, enrolledCount, todayRows, trendAgg] = await Promise.all([
      TeacherStaff.countDocuments(teacherFilter),
      TeacherFaceBiometric.countDocuments(bioFilter),
      TeacherAttendance.find({ ...attBase, date: today })
        .sort({ updatedAt: -1 })
        .populate({ path: 'teacherId', match: { deletedAt: null }, select: 'staffCode fullName position department photoUrl' })
        .lean(),
      TeacherAttendance.aggregate([
        { $match: { ...attBase, date: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: '$date',
            present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
            late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 7 },
      ]),
    ]);

    const presentToday = todayRows.filter((r) => r.status === 'present').length;
    const lateToday = todayRows.filter((r) => r.status === 'late').length;
    const absentToday = todayRows.filter((r) => r.status === 'absent').length;
    const checkedOutToday = todayRows.filter((r) => Boolean(r.checkOutTime)).length;
    const unmarkedCount = Math.max(totalTeachers - todayRows.length, 0);

    return sendSuccess(res, {
      date: today,
      kpis: {
        totalStudents: totalTeachers,
        totalTeachers,
        enrolledCount,
        presentToday,
        lateToday,
        absentToday,
        checkedOutToday,
        unmarkedCount,
      },
      trend: trendAgg.reverse().map((r) => ({ date: r._id, present: r.present, late: r.late, absent: r.absent })),
      todayScans: todayRows.filter((r) => r.teacherId).slice(0, 30),
      notifications: [],
    });
  } catch (err) {
    return next(err);
  }
}
