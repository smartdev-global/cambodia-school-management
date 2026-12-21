import mongoose from 'mongoose';
import {
  Student,
  TeacherStaff,
  TuitionInvoice,
  ParentNotificationLog,
} from '../models/index.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { logAudit } from '../middlewares/audit.js';

function isValidObjectId(id) {
  return Boolean(id) && mongoose.Types.ObjectId.isValid(String(id));
}

async function resolveRecipients({ audience, branchId, classroomId }) {
  const validBranch = branchId && isValidObjectId(branchId) ? branchId : null;

  if (audience === 'teachers') {
    const f = { deletedAt: null, isActive: true };
    if (validBranch) f.branchId = validBranch;
    const teachers = await TeacherStaff.find(f).select('staffCode fullName phone email branchId').lean();
    return teachers.map((t) => ({
      teacherId: t._id,
      studentId: null,
      branchId: t.branchId || null,
      recipient: t.phone || t.fullName?.en || t.staffCode,
      name: t.fullName?.en || t.fullName?.km || t.staffCode,
    }));
  }

  const stFilter = { deletedAt: null, enrollmentStatus: 'active' };
  if (validBranch) stFilter.branchId = validBranch;

  if (audience === 'classroom' && isValidObjectId(classroomId)) {
    stFilter.classroomId = classroomId;
  } else if (audience === 'overdue_tuition') {
    const invFilter = {
      deletedAt: null,
      status: { $in: ['unpaid', 'partial', 'overdue'] },
    };
    if (validBranch) invFilter.branchId = validBranch;
    const invStudentIds = await TuitionInvoice.distinct('studentId', invFilter);
    stFilter._id = { $in: invStudentIds };
  }

  const students = await Student.find(stFilter)
    .select('studentCode fullNameEn guardianName guardianPhone branchId')
    .lean();

  return students.map((s) => ({
    studentId: s._id,
    teacherId: null,
    branchId: s.branchId || null,
    recipient: s.guardianPhone || s.guardianName || s.fullNameEn,
    name: s.fullNameEn,
  }));
}

export async function previewBroadcastRecipients(req, res, next) {
  try {
    const { audience = 'all_students', branchId = '', classroomId = '' } = req.query;
    const list = await resolveRecipients({ audience, branchId, classroomId });
    return sendSuccess(res, { count: list.length });
  } catch (err) {
    return next(err);
  }
}

export async function sendBroadcast(req, res, next) {
  try {
    const {
      audience = 'all_students',
      branchId = '',
      classroomId = '',
      title = '',
      message = '',
    } = req.body;

    if (!String(message).trim()) {
      return sendError(res, 'Please enter an announcement message', 400);
    }

    const recipients = await resolveRecipients({ audience, branchId, classroomId });
    if (recipients.length === 0) {
      return sendError(res, 'No recipients match the selected audience', 400);
    }

    const fullMessage = String(title).trim()
      ? `[${String(title).trim()}] ${String(message).trim()}`
      : String(message).trim();

    const telegramToken = process.env.TELEGRAM_BOT_TOKEN;
    const telegramChatId = process.env.TELEGRAM_CHAT_ID;

    let channel = 'in_app';
    let tgStatus = 'logged';
    let tgError = '';

    // Send one summary dispatch via Telegram if configured (avoids spamming group chat N times)
    if (telegramToken && telegramChatId) {
      channel = 'telegram';
      try {
        const resp = await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(5000),
          body: JSON.stringify({
            chat_id: telegramChatId,
            text: `${fullMessage}\n\n(Audience: ${audience} • ${recipients.length} recipient(s))`,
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
    const docs = recipients.map((r) => ({
      studentId: r.studentId,
      teacherId: r.teacherId,
      branchId: r.branchId,
      eventType: 'announcement',
      channel,
      recipient: r.recipient,
      message: fullMessage,
      status: tgStatus,
      sentAt: now,
      error: tgError,
      createdBy: req.user?.id || null,
    }));

    await ParentNotificationLog.insertMany(docs);
    await logAudit(req, 'SEND_BROADCAST', 'parentNotificationLog', null, {
      audience,
      recipientCount: recipients.length,
      channel,
      status: tgStatus,
    });

    return sendSuccess(
      res,
      { recipientCount: recipients.length, channel, status: tgStatus },
      `Announcement sent to ${recipients.length} recipient(s)`
    );
  } catch (err) {
    return next(err);
  }
}

export async function listBroadcastHistory(req, res, next) {
  try {
    const match = { deletedAt: null, eventType: 'announcement' };
    if (req.query.branchId && isValidObjectId(req.query.branchId)) {
      match.branchId = new mongoose.Types.ObjectId(req.query.branchId);
    }

    const history = await ParentNotificationLog.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            message: '$message',
            channel: '$channel',
            status: '$status',
            sentMinute: { $dateToString: { format: '%Y-%m-%d %H:%M', date: '$sentAt' } },
          },
          count: { $sum: 1 },
          sentAt: { $max: '$sentAt' },
        },
      },
      { $sort: { sentAt: -1 } },
      { $limit: 40 },
    ]);

    return sendSuccess(
      res,
      history.map((h) => ({
        message: h._id.message,
        channel: h._id.channel,
        status: h._id.status,
        count: h.count,
        sentAt: h.sentAt,
      }))
    );
  } catch (err) {
    return next(err);
  }
}
