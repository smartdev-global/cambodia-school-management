import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  WorkConfirmation,
  FinanceTransaction,
  ClassTimetableSlot,
  TeacherStaff,
  Student,
} from '../models/index.js';
import { createCrudHandlers } from '../utils/crudFactory.js';
import { sendSuccess, sendPaginated, sendError } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/pagination.js';
import { logAudit } from '../middlewares/audit.js';
import { escapeRegex } from '../utils/validators.js';

function badRequest(msg) {
  const err = new Error(msg);
  err.statusCode = 400;
  return err;
}

function conflictError(msg) {
  const err = new Error(msg);
  err.statusCode = 409;
  return err;
}

function isValidObjectId(id) {
  return Boolean(id) && mongoose.Types.ObjectId.isValid(String(id));
}

function generateCode(prefix, len = 5) {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(len).toString('hex').toUpperCase().slice(0, len);
  return `${prefix}-${year}-${rand}`;
}

/* ===========================
 * TEACHER WORK CONFIRMATIONS
 * =========================== */
export const workConfirmationCrud = createCrudHandlers({
  Model: WorkConfirmation,
  resourceName: 'workConfirmation',
  searchFields: ['referenceCode', 'purpose', 'purposeNote', 'signatoryName'],
  defaultSort: { issueDate: -1, createdAt: -1 },
  populate: [
    { path: 'teacherId', match: { deletedAt: null }, select: 'staffCode fullName position department email phone salaryUsd photoUrl' },
    { path: 'branchId', match: { deletedAt: null }, select: 'code name logoUrl address cambodiaAddress phone email managerId' },
  ],
  beforeCreate: async (payload, req) => {
    if (!payload.teacherId || !isValidObjectId(payload.teacherId)) {
      throw badRequest('Please select a valid teacher/staff member');
    }
    const teacher = await TeacherStaff.findOne({ _id: payload.teacherId, deletedAt: null }).lean();
    if (!teacher) throw badRequest('Teacher/staff member not found');

    payload.referenceCode = payload.referenceCode?.trim()
      ? payload.referenceCode.trim().toUpperCase()
      : generateCode('WC', 5);
    if (!payload.positionLabel?.en && teacher.position?.en) {
      payload.positionLabel = { en: teacher.position.en, km: teacher.position.km || '' };
    }
    if (!payload.monthlySalaryUsd && teacher.salaryUsd) {
      payload.monthlySalaryUsd = Number(teacher.salaryUsd) || 0;
    }
    if (!payload.branchId) payload.branchId = null;
    payload.issuedBy = req.user?.id || null;
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.branchId === '') payload.branchId = null;
    return payload;
  },
});

export async function toggleWorkConfirmationStatus(req, res, next) {
  try {
    const doc = await WorkConfirmation.findOne({ _id: req.params.id, deletedAt: null });
    if (!doc) return sendError(res, 'Work confirmation not found', 404);
    const allowed = new Set(['draft', 'issued', 'revoked']);
    doc.status = allowed.has(req.body.status) ? req.body.status : 'issued';
    doc.updatedBy = req.user?.id || null;
    await doc.save();
    await logAudit(req, 'UPDATE_STATUS', 'workConfirmation', doc._id, { status: doc.status });
    return sendSuccess(res, doc, `Work confirmation marked as ${doc.status}`);
  } catch (err) {
    return next(err);
  }
}

function roundMoney(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Build contiguous YYYY-MM list of length `count` ending at `endMonth`.
 * Handles year rollover cleanly (e.g. 2026-02 -> 2025-09..2026-02).
 */
function buildMonthWindow(endMonth, count = 6) {
  const safe = /^\d{4}-\d{2}$/.test(String(endMonth || ''))
    ? String(endMonth)
    : new Date().toISOString().slice(0, 7);
  const [yStr, mStr] = safe.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1; // 0-based
  const out = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(year, monthIdx - offset, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

/* ===========================
 * INCOME & EXPENSE (FINANCE)
 * =========================== */
const baseFinanceCrud = createCrudHandlers({
  Model: FinanceTransaction,
  resourceName: 'financeTransaction',
  searchFields: ['transactionCode', 'title', 'category', 'referenceNo', 'description'],
  defaultSort: { transactionDate: -1, createdAt: -1 },
  beforeCreate: async (payload) => {
    if (!payload.title?.trim()) throw badRequest('Transaction title is required');
    const amount = roundMoney(payload.amountUsd);
    if (amount <= 0) throw badRequest('Amount must be greater than 0');
    payload.amountUsd = amount;
    if (payload.category) payload.category = String(payload.category).trim().toLowerCase();
    payload.transactionCode = payload.transactionCode?.trim()
      ? payload.transactionCode.trim().toUpperCase()
      : generateCode('TX', 5);
    if (!payload.transactionDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(payload.transactionDate))) {
      payload.transactionDate = new Date().toISOString().slice(0, 10);
    }
    for (const key of ['branchId', 'studentId', 'teacherId']) {
      if (!payload[key]) payload[key] = null;
    }
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.title !== undefined && !String(payload.title).trim()) {
      throw badRequest('Transaction title is required');
    }
    if (payload.amountUsd !== undefined) {
      const amount = roundMoney(payload.amountUsd);
      if (amount <= 0) throw badRequest('Amount must be greater than 0');
      payload.amountUsd = amount;
    }
    if (payload.category !== undefined) {
      payload.category = String(payload.category).trim().toLowerCase();
    }
    if (payload.transactionDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(payload.transactionDate))) {
      throw badRequest('Transaction date must be in YYYY-MM-DD format');
    }
    for (const key of ['branchId', 'studentId', 'teacherId']) {
      if (payload[key] === '') payload[key] = null;
    }
    return payload;
  },
  beforeRemove: async (doc) => {
    const desc = String(doc?.description || '');
    if (desc.startsWith('Auto-posted from invoice ')) {
      throw badRequest('Auto-posted invoice income must be voided from Tuition Invoices so both ledgers stay in sync.');
    }
    if (desc.startsWith('Auto-posted from payroll ')) {
      throw badRequest('Auto-posted payroll expense must be voided from Payroll & Payslips so both ledgers stay in sync.');
    }
  },
});

export const financeCrud = {
  ...baseFinanceCrud,
  list: async (req, res, next) => {
    try {
      const { page, limit: rawLimit, search } = parsePagination(req.query);
      const limit = Math.min(Math.max(rawLimit || 50, 1), 500);
      const skip = (page - 1) * limit;
      const filter = { deletedAt: null };
      if (req.query.type === 'income' || req.query.type === 'expense') filter.type = req.query.type;
      if (req.query.category) filter.category = String(req.query.category).trim().toLowerCase();
      if (req.query.status) filter.status = String(req.query.status).trim();
      if (req.query.branchId && isValidObjectId(req.query.branchId)) filter.branchId = req.query.branchId;
      if (req.query.month && /^\d{4}-\d{2}$/.test(String(req.query.month))) {
        filter.transactionDate = { $regex: `^${escapeRegex(String(req.query.month))}-` };
      }
      if (search) {
        const regex = new RegExp(escapeRegex(search), 'i');
        const matchedStudents = await Student.find({
          deletedAt: null,
          $or: [{ studentCode: regex }, { fullNameEn: regex }, { fullNameKm: regex }],
        })
          .select('_id')
          .lean();
        const orClauses = ['transactionCode', 'title', 'category', 'referenceNo', 'description'].map((f) => ({ [f]: regex }));
        if (matchedStudents.length > 0) {
          orClauses.push({ studentId: { $in: matchedStudents.map((s) => s._id) } });
        }
        filter.$or = orClauses;
      }

      const [items, total] = await Promise.all([
        FinanceTransaction.find(filter)
          .sort({ transactionDate: -1, createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate({ path: 'branchId', match: { deletedAt: null }, select: 'code name' })
          .populate({ path: 'studentId', match: { deletedAt: null }, select: 'studentCode fullNameEn' })
          .populate({ path: 'teacherId', match: { deletedAt: null }, select: 'staffCode fullName' })
          .lean(),
        FinanceTransaction.countDocuments(filter),
      ]);
      return sendPaginated(res, items, total, page, limit);
    } catch (err) {
      return next(err);
    }
  },
};

export async function getFinanceSummary(req, res, next) {
  try {
    const rawMonth = String(req.query.month || new Date().toISOString().slice(0, 7)).trim();
    const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : new Date().toISOString().slice(0, 7);

    const scopeMatch = { deletedAt: null };
    if (req.query.branchId && isValidObjectId(req.query.branchId)) {
      scopeMatch.branchId = new mongoose.Types.ObjectId(req.query.branchId);
    }

    const realizedBase = { ...scopeMatch, status: 'completed' };
    const monthRegex = { $regex: `^${escapeRegex(month)}-` };
    const realizedMonthMatch = { ...realizedBase, transactionDate: monthRegex };
    const pendingMonthMatch = { ...scopeMatch, status: 'pending', transactionDate: monthRegex };

    // Contiguous 6-month window ending strictly at the selected month
    const monthWindow = buildMonthWindow(month, 6);
    const windowStartDate = `${monthWindow[0]}-01`;
    const windowEndDate = `${monthWindow[monthWindow.length - 1]}-31`;
    const trendMatch = {
      ...realizedBase,
      transactionDate: { $gte: windowStartDate, $lte: windowEndDate },
    };

    const [totalsAgg, pendingAgg, categoryAgg, paymentAgg, trendAgg, allTimeAgg] = await Promise.all([
      FinanceTransaction.aggregate([
        { $match: realizedMonthMatch },
        { $group: { _id: '$type', total: { $sum: '$amountUsd' }, count: { $sum: 1 } } },
      ]),
      FinanceTransaction.aggregate([
        { $match: pendingMonthMatch },
        { $group: { _id: '$type', total: { $sum: '$amountUsd' }, count: { $sum: 1 } } },
      ]),
      FinanceTransaction.aggregate([
        { $match: realizedMonthMatch },
        {
          $group: {
            _id: { type: '$type', category: '$category' },
            total: { $sum: '$amountUsd' },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      FinanceTransaction.aggregate([
        { $match: realizedMonthMatch },
        {
          $group: {
            _id: { method: '$paymentMethod', type: '$type' },
            total: { $sum: '$amountUsd' },
            count: { $sum: 1 },
          },
        },
      ]),
      FinanceTransaction.aggregate([
        { $match: trendMatch },
        {
          $group: {
            _id: { month: { $substr: ['$transactionDate', 0, 7] }, type: '$type' },
            total: { $sum: '$amountUsd' },
          },
        },
      ]),
      FinanceTransaction.aggregate([
        { $match: realizedBase },
        { $group: { _id: '$type', total: { $sum: '$amountUsd' } } },
      ]),
    ]);

    const incRow = totalsAgg.find((t) => t._id === 'income');
    const expRow = totalsAgg.find((t) => t._id === 'expense');
    const totalIncome = roundMoney(incRow?.total || 0);
    const totalExpense = roundMoney(expRow?.total || 0);
    const netBalance = roundMoney(totalIncome - totalExpense);

    const pendIncRow = pendingAgg.find((t) => t._id === 'income');
    const pendExpRow = pendingAgg.find((t) => t._id === 'expense');
    const pendingIncome = roundMoney(pendIncRow?.total || 0);
    const pendingExpense = roundMoney(pendExpRow?.total || 0);
    const pendingCount = (pendIncRow?.count || 0) + (pendExpRow?.count || 0);

    // Build contiguous 6-month trend array (fills $0 months, excludes future months)
    const trendLookup = new Map();
    for (const row of trendAgg) {
      const key = row._id.month;
      const cur = trendLookup.get(key) || { income: 0, expense: 0 };
      cur[row._id.type] = roundMoney(row.total);
      trendLookup.set(key, cur);
    }
    const trend = monthWindow.map((m) => {
      const entry = trendLookup.get(m) || { income: 0, expense: 0 };
      return {
        month: m,
        income: entry.income,
        expense: entry.expense,
        net: roundMoney(entry.income - entry.expense),
      };
    });

    const categories = categoryAgg.map((c) => ({
      type: c._id.type,
      category: c._id.category,
      total: roundMoney(c.total),
      count: c.count || 0,
    }));

    const pmMap = new Map();
    for (const row of paymentAgg) {
      const method = row._id.method || 'other';
      const cur = pmMap.get(method) || { method, income: 0, expense: 0, count: 0 };
      cur[row._id.type] = roundMoney(row.total);
      cur.count += row.count || 0;
      pmMap.set(method, cur);
    }
    const paymentMethods = [...pmMap.values()].sort(
      (a, b) => (b.income + b.expense) - (a.income + a.expense)
    );

    const allTimeIncome = roundMoney(allTimeAgg.find((t) => t._id === 'income')?.total || 0);
    const allTimeExpense = roundMoney(allTimeAgg.find((t) => t._id === 'expense')?.total || 0);

    return sendSuccess(res, {
      month,
      totalIncome,
      totalExpense,
      netBalance,
      incomeCount: incRow?.count || 0,
      expenseCount: expRow?.count || 0,
      marginPct: totalIncome > 0 ? Math.round((netBalance / totalIncome) * 1000) / 10 : 0,
      pendingCount,
      pendingIncome,
      pendingExpense,
      allTimeIncome,
      allTimeExpense,
      allTimeNet: roundMoney(allTimeIncome - allTimeExpense),
      categories,
      paymentMethods,
      trend,
    });
  } catch (err) {
    return next(err);
  }
}

/* ===========================
 * CLASS TIMETABLE
 * =========================== */
async function checkTimetableConflict(payload, excludeId = null) {
  const { dayOfWeek, startTime, endTime, classroomId, teacherId } = payload;
  if (!dayOfWeek || !startTime || !endTime) return;
  if (endTime <= startTime) {
    throw badRequest('End time must be after start time');
  }

  const baseFilter = {
    deletedAt: null,
    isActive: true,
    dayOfWeek,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  };

  if (classroomId && isValidObjectId(classroomId)) {
    const roomHit = await ClassTimetableSlot.findOne({ ...baseFilter, classroomId })
      .populate('subjectId', 'code name')
      .lean();
    if (roomHit) {
      throw conflictError(
        `Classroom conflict: already booked for "${roomHit.subjectId?.name?.en || roomHit.subjectId?.code || 'another class'}" (${roomHit.startTime}–${roomHit.endTime})`
      );
    }
  }

  if (teacherId && isValidObjectId(teacherId)) {
    const teacherHit = await ClassTimetableSlot.findOne({ ...baseFilter, teacherId })
      .populate('classroomId', 'code name')
      .lean();
    if (teacherHit) {
      throw conflictError(
        `Teacher conflict: already assigned to "${teacherHit.classroomId?.name?.en || teacherHit.classroomId?.code || 'another room'}" (${teacherHit.startTime}–${teacherHit.endTime})`
      );
    }
  }
}

const baseTimetableCrud = createCrudHandlers({
  Model: ClassTimetableSlot,
  resourceName: 'timetableSlot',
  defaultSort: { startTime: 1 },
  populate: [
    { path: 'branchId', match: { deletedAt: null }, select: 'code name' },
    { path: 'academicYearId', match: { deletedAt: null }, select: 'code name' },
    { path: 'classroomId', match: { deletedAt: null }, select: 'code name roomNumber building' },
    { path: 'shiftId', match: { deletedAt: null }, select: 'code name' },
    { path: 'gradeId', match: { deletedAt: null }, select: 'code name' },
    { path: 'subjectId', match: { deletedAt: null }, select: 'code name hoursPerWeek totalSessions' },
    { path: 'teacherId', match: { deletedAt: null }, select: 'staffCode fullName' },
  ],
  beforeCreate: async (payload) => {
    if (!payload.classroomId || !payload.subjectId) {
      throw badRequest('Classroom and Subject are required');
    }
    for (const key of ['branchId', 'academicYearId', 'shiftId', 'gradeId', 'teacherId']) {
      if (!payload[key]) payload[key] = null;
    }
    await checkTimetableConflict(payload);
    return payload;
  },
  beforeUpdate: async (payload, existing) => {
    for (const key of ['branchId', 'academicYearId', 'shiftId', 'gradeId', 'teacherId']) {
      if (payload[key] === '') payload[key] = null;
    }
    const merged = {
      dayOfWeek: payload.dayOfWeek ?? existing.dayOfWeek,
      startTime: payload.startTime ?? existing.startTime,
      endTime: payload.endTime ?? existing.endTime,
      classroomId: payload.classroomId !== undefined ? payload.classroomId : existing.classroomId,
      teacherId: payload.teacherId !== undefined ? payload.teacherId : existing.teacherId,
    };
    await checkTimetableConflict(merged, existing._id);
    return payload;
  },
});

export const timetableCrud = {
  ...baseTimetableCrud,
  list: async (req, res, next) => {
    try {
      const filter = { deletedAt: null };
      if (req.query.branchId && isValidObjectId(req.query.branchId)) filter.branchId = req.query.branchId;
      if (req.query.academicYearId && isValidObjectId(req.query.academicYearId)) filter.academicYearId = req.query.academicYearId;
      if (req.query.classroomId && isValidObjectId(req.query.classroomId)) filter.classroomId = req.query.classroomId;
      if (req.query.teacherId && isValidObjectId(req.query.teacherId)) filter.teacherId = req.query.teacherId;
      if (req.query.shiftId && isValidObjectId(req.query.shiftId)) filter.shiftId = req.query.shiftId;
      if (req.query.dayOfWeek) filter.dayOfWeek = String(req.query.dayOfWeek).trim();

      const items = await ClassTimetableSlot.find(filter)
        .sort({ startTime: 1, dayOfWeek: 1 })
        .populate([
          { path: 'branchId', match: { deletedAt: null }, select: 'code name' },
          { path: 'academicYearId', match: { deletedAt: null }, select: 'code name' },
          { path: 'classroomId', match: { deletedAt: null }, select: 'code name roomNumber building' },
          { path: 'shiftId', match: { deletedAt: null }, select: 'code name' },
          { path: 'gradeId', match: { deletedAt: null }, select: 'code name' },
          { path: 'subjectId', match: { deletedAt: null }, select: 'code name hoursPerWeek totalSessions' },
          { path: 'teacherId', match: { deletedAt: null }, select: 'staffCode fullName' },
        ])
        .lean();

      return sendSuccess(res, items);
    } catch (err) {
      return next(err);
    }
  },
};
