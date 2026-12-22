import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  TuitionInvoice,
  StudentScore,
  TeacherPayroll,
  TeacherAttendance,
  FinanceTransaction,
  Student,
  TeacherStaff,
} from '../models/index.js';
import { sendSuccess, sendPaginated, sendError } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/pagination.js';
import { logAudit } from '../middlewares/audit.js';
import { escapeRegex } from '../utils/validators.js';

function roundMoney(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

function isValidObjectId(id) {
  return Boolean(id) && mongoose.Types.ObjectId.isValid(String(id));
}

function generateCode(prefix, len = 5) {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(len).toString('hex').toUpperCase().slice(0, len);
  return `${prefix}-${year}-${rand}`;
}

function computeLetterGrade(score, maxScore = 100) {
  const pct = maxScore > 0 ? (Number(score) / Number(maxScore)) * 100 : 0;
  if (pct >= 90) return 'A';
  if (pct >= 80) return 'B';
  if (pct >= 70) return 'C';
  if (pct >= 60) return 'D';
  if (pct >= 50) return 'E';
  return 'F';
}

function computeInvoiceStatus(totalUsd, paidUsd, dueDate, currentStatus) {
  if (currentStatus === 'cancelled') return 'cancelled';
  if (paidUsd >= totalUsd && totalUsd > 0) return 'paid';
  if (paidUsd > 0) return 'partial';
  const today = new Date().toISOString().slice(0, 10);
  if (dueDate && dueDate < today) return 'overdue';
  return 'unpaid';
}

async function refreshOverdueInvoices() {
  const today = new Date().toISOString().slice(0, 10);
  await TuitionInvoice.updateMany(
    {
      deletedAt: null,
      status: { $in: ['unpaid', 'partial'] },
      balanceUsd: { $gt: 0 },
      dueDate: { $ne: '', $lt: today },
    },
    { $set: { status: 'overdue' } }
  );
}

async function recalculateStudentTuitionStatus(studentId) {
  if (!studentId) return;
  const sid = studentId?._id || studentId;
  const activeInvoices = await TuitionInvoice.find({
    studentId: sid,
    deletedAt: null,
    status: { $ne: 'cancelled' },
  })
    .select('totalUsd paidUsd balanceUsd')
    .lean();

  let nextStatus = 'unpaid';
  if (activeInvoices.length > 0) {
    const totalBilled = activeInvoices.reduce((s, inv) => s + Number(inv.totalUsd || 0), 0);
    const totalPaid = activeInvoices.reduce((s, inv) => s + Number(inv.paidUsd || 0), 0);
    const totalBalance = activeInvoices.reduce((s, inv) => s + Number(inv.balanceUsd || 0), 0);
    if (totalBilled > 0 && totalBalance <= 0.009) {
      nextStatus = 'paid';
    } else if (totalPaid > 0) {
      nextStatus = 'partial';
    }
  }
  await Student.updateOne({ _id: sid }, { $set: { tuitionStatus: nextStatus } });
}

/* ===================================
 * 1. TUITION INVOICES & RECEIPTS
 * =================================== */
export async function listInvoices(req, res, next) {
  try {
    await refreshOverdueInvoices();
    const { page, limit: rawLimit, search } = parsePagination(req.query);
    const limit = Math.min(Math.max(rawLimit || 50, 1), 300);
    const skip = (page - 1) * limit;
    const filter = { deletedAt: null };
    if (req.query.month && /^\d{4}-\d{2}$/.test(String(req.query.month))) {
      filter.billingMonth = String(req.query.month);
    }
    if (req.query.status) filter.status = String(req.query.status).trim();
    if (req.query.branchId && isValidObjectId(req.query.branchId)) filter.branchId = req.query.branchId;
    if (req.query.studentId && isValidObjectId(req.query.studentId)) filter.studentId = req.query.studentId;
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const matchedStudents = await Student.find({
        deletedAt: null,
        $or: [{ studentCode: regex }, { fullNameEn: regex }, { fullNameKm: regex }],
      })
        .select('_id')
        .lean();
      const orClauses = [{ invoiceCode: regex }, { notes: regex }];
      if (matchedStudents.length > 0) {
        orClauses.push({ studentId: { $in: matchedStudents.map((s) => s._id) } });
      }
      filter.$or = orClauses;
    }

    const [items, total] = await Promise.all([
      TuitionInvoice.find(filter)
        .sort({ billingMonth: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({ path: 'studentId', select: 'studentCode fullNameEn fullNameKm gradeLevel gradeId phone photoUrl subjectIds tuitionFeeUsd finalTuitionFeeUsd discountAmountUsd deletedAt' })
        .populate({ path: 'branchId', match: { deletedAt: null }, select: 'code name phone email address logoUrl' })
        .populate({ path: 'gradeId', match: { deletedAt: null }, select: 'code name' })
        .populate({ path: 'subjectId', match: { deletedAt: null }, select: 'code name' })
        .populate({ path: 'promotionId', match: { deletedAt: null }, select: 'code name discountType discountValue' })
        .lean(),
      TuitionInvoice.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getInvoiceSummary(req, res, next) {
  try {
    await refreshOverdueInvoices();
    const match = { deletedAt: null, status: { $ne: 'cancelled' } };
    if (req.query.month && /^\d{4}-\d{2}$/.test(String(req.query.month))) {
      match.billingMonth = String(req.query.month);
    }
    if (req.query.branchId && isValidObjectId(req.query.branchId)) {
      match.branchId = new mongoose.Types.ObjectId(req.query.branchId);
    }

    const [agg] = await TuitionInvoice.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalBilled: { $sum: '$totalUsd' },
          totalCollected: { $sum: '$paidUsd' },
          totalOutstanding: { $sum: '$balanceUsd' },
          count: { $sum: 1 },
          paidCount: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] } },
          overdueCount: { $sum: { $cond: [{ $eq: ['$status', 'overdue'] }, 1, 0] } },
        },
      },
    ]);

    return sendSuccess(res, {
      totalBilled: roundMoney(agg?.totalBilled || 0),
      totalCollected: roundMoney(agg?.totalCollected || 0),
      totalOutstanding: roundMoney(agg?.totalOutstanding || 0),
      count: agg?.count || 0,
      paidCount: agg?.paidCount || 0,
      overdueCount: agg?.overdueCount || 0,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createInvoice(req, res, next) {
  try {
    const {
      studentId,
      subjectId = null,
      billingMonth,
      dueDate,
      items = [],
      discountType = 'fixed',
      discountValue,
      discountUsd = 0,
      notes = '',
    } = req.body;
    if (!isValidObjectId(studentId)) return sendError(res, 'Please select a valid student', 400);
    const student = await Student.findOne({ _id: studentId, deletedAt: null }).lean();
    if (!student) return sendError(res, 'Student not found', 404);

    const safeMonth = /^\d{4}-\d{2}$/.test(String(billingMonth || ''))
      ? String(billingMonth)
      : new Date().toISOString().slice(0, 7);
    const safeDueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dueDate || ''))
      ? String(dueDate)
      : `${safeMonth}-10`;

    const cleanItems = Array.isArray(items) && items.length > 0
      ? items
          .filter((i) => i?.label?.trim() && Number(i.amountUsd) >= 0)
          .map((i) => ({
            label: i.label.trim(),
            feeType: ['monthly', 'course', 'semester', 'other'].includes(i.feeType) ? i.feeType : 'monthly',
            amountUsd: roundMoney(i.amountUsd),
          }))
      : [{ label: `Monthly Tuition (${safeMonth})`, feeType: 'monthly', amountUsd: roundMoney(student.finalTuitionFeeUsd || student.tuitionFeeUsd || 0) }];

    const subtotalUsd = roundMoney(cleanItems.reduce((sum, i) => sum + i.amountUsd, 0));
    if (subtotalUsd <= 0) return sendError(res, 'Invoice amount must be greater than $0', 400);

    const safeDiscountType = discountType === 'percentage' ? 'percentage' : 'fixed';
    const rawDiscountVal = Number(discountValue !== undefined ? discountValue : discountUsd);
    if (!Number.isFinite(rawDiscountVal) || rawDiscountVal < 0) {
      return sendError(res, 'Discount must be 0 or greater', 400);
    }

    let safeDiscountValue = roundMoney(rawDiscountVal);
    let safeDiscount = 0;
    if (safeDiscountType === 'percentage') {
      if (rawDiscountVal > 100) {
        return sendError(res, 'Discount percentage cannot exceed 100%', 400);
      }
      safeDiscount = roundMoney((subtotalUsd * safeDiscountValue) / 100);
    } else {
      if (rawDiscountVal > subtotalUsd + 0.001) {
        return sendError(res, 'Discount amount cannot exceed invoice subtotal', 400);
      }
      safeDiscount = Math.min(safeDiscountValue, subtotalUsd);
      safeDiscountValue = safeDiscount;
    }

    const totalUsd = roundMoney(Math.max(subtotalUsd - safeDiscount, 0));
    const initialStatus = totalUsd === 0 ? 'paid' : computeInvoiceStatus(totalUsd, 0, safeDueDate, 'unpaid');

    const invoice = await TuitionInvoice.create({
      invoiceCode: generateCode('INV', 5),
      studentId: student._id,
      branchId: req.body.branchId || student.branchId || null,
      academicYearId: student.academicYearId || null,
      gradeId: student.gradeId || null,
      subjectId: isValidObjectId(subjectId) ? subjectId : null,
      promotionId: student.promotionId || null,
      billingMonth: safeMonth,
      dueDate: safeDueDate,
      items: cleanItems,
      subtotalUsd,
      discountType: safeDiscountType,
      discountValue: safeDiscountValue,
      discountUsd: safeDiscount,
      totalUsd,
      paidUsd: 0,
      balanceUsd: totalUsd,
      status: initialStatus,
      notes: String(notes || '').trim(),
      createdBy: req.user?.id || null,
    });

    await recalculateStudentTuitionStatus(student._id);
    await logAudit(req, 'CREATE', 'tuitionInvoice', invoice._id, {
      invoiceCode: invoice.invoiceCode,
      subtotalUsd,
      discountType: safeDiscountType,
      discountValue: safeDiscountValue,
      discountUsd: safeDiscount,
      totalUsd,
    });
    return sendSuccess(res, invoice, 'Invoice created', 201);
  } catch (err) {
    return next(err);
  }
}

export async function bulkGenerateInvoices(req, res, next) {
  try {
    const safeMonth = /^\d{4}-\d{2}$/.test(String(req.body.billingMonth || ''))
      ? String(req.body.billingMonth)
      : new Date().toISOString().slice(0, 7);
    const safeDueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.dueDate || ''))
      ? String(req.body.dueDate)
      : `${safeMonth}-10`;

    const studentFilter = { deletedAt: null, enrollmentStatus: 'active' };
    if (req.body.branchId && isValidObjectId(req.body.branchId)) {
      studentFilter.branchId = req.body.branchId;
    }

    const students = await Student.find(studentFilter).lean();
    if (students.length === 0) {
      return sendSuccess(res, { created: 0, skipped: 0 }, 'No active students found');
    }

    const existing = await TuitionInvoice.find({
      deletedAt: null,
      billingMonth: safeMonth,
      studentId: { $in: students.map((s) => s._id) },
    })
      .select('studentId')
      .lean();
    const existingSet = new Set(existing.map((e) => String(e.studentId)));

    const docsToInsert = [];
    let skipped = 0;
    for (const st of students) {
      if (existingSet.has(String(st._id))) {
        skipped += 1;
        continue;
      }
      const fee = roundMoney(st.finalTuitionFeeUsd || st.tuitionFeeUsd || req.body.defaultAmountUsd || 0);
      if (fee <= 0) {
        skipped += 1;
        continue;
      }
      const discount = roundMoney(st.discountAmountUsd || 0);
      const subtotal = roundMoney(fee + discount);
      docsToInsert.push({
        invoiceCode: generateCode('INV', 5),
        studentId: st._id,
        branchId: st.branchId || null,
        academicYearId: st.academicYearId || null,
        gradeId: st.gradeId || null,
        promotionId: st.promotionId || null,
        billingMonth: safeMonth,
        dueDate: safeDueDate,
        items: [{ label: `Monthly Tuition (${safeMonth})`, amountUsd: subtotal }],
        subtotalUsd: subtotal,
        discountUsd: discount,
        totalUsd: fee,
        paidUsd: 0,
        balanceUsd: fee,
        status: computeInvoiceStatus(fee, 0, safeDueDate, 'unpaid'),
        createdBy: req.user?.id || null,
      });
    }

    if (docsToInsert.length > 0) {
      await TuitionInvoice.insertMany(docsToInsert);
    }
    const created = docsToInsert.length;

    await logAudit(req, 'BULK_CREATE', 'tuitionInvoice', null, { billingMonth: safeMonth, created, skipped });
    return sendSuccess(res, { created, skipped }, `Generated ${created} invoice(s), skipped ${skipped}`);
  } catch (err) {
    return next(err);
  }
}

export async function recordInvoicePayment(req, res, next) {
  try {
    const invoice = await TuitionInvoice.findOne({ _id: req.params.id, deletedAt: null }).populate(
      'studentId',
      'studentCode fullNameEn'
    );
    if (!invoice) return sendError(res, 'Invoice not found', 404);
    if (invoice.status === 'cancelled') return sendError(res, 'Cannot pay a cancelled invoice', 400);

    const amountUsd = roundMoney(req.body.amountUsd);
    if (amountUsd <= 0) return sendError(res, 'Payment amount must be greater than $0', 400);
    if (amountUsd > invoice.balanceUsd + 0.001) {
      return sendError(res, `Payment exceeds remaining balance ($${invoice.balanceUsd})`, 400);
    }

    const paidAt = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.paidAt || ''))
      ? String(req.body.paidAt)
      : new Date().toISOString().slice(0, 10);
    const method = req.body.method || 'aba_bank';
    const referenceNo = String(req.body.referenceNo || invoice.invoiceCode).trim();

    // Auto-record realized completed income in FinanceTransaction!
    const financeTx = await FinanceTransaction.create({
      transactionCode: generateCode('TX', 5),
      type: 'income',
      category: 'tuition',
      title: `Tuition Payment — ${invoice.studentId?.fullNameEn || invoice.invoiceCode} (${invoice.billingMonth})`,
      description: `Auto-posted from invoice ${invoice.invoiceCode}`,
      amountUsd,
      paymentMethod: method,
      transactionDate: paidAt,
      branchId: invoice.branchId || null,
      studentId: invoice.studentId?._id || invoice.studentId || null,
      referenceNo,
      status: 'completed',
      createdBy: req.user?.id || null,
    });

    invoice.payments.push({
      amountUsd,
      method,
      paidAt,
      referenceNo,
      financeTransactionId: financeTx._id,
      notes: String(req.body.notes || '').trim(),
      receivedBy: req.user?.id || null,
    });
    invoice.paidUsd = roundMoney(invoice.paidUsd + amountUsd);
    invoice.balanceUsd = roundMoney(Math.max(invoice.totalUsd - invoice.paidUsd, 0));
    invoice.status = computeInvoiceStatus(invoice.totalUsd, invoice.paidUsd, invoice.dueDate, invoice.status);
    invoice.updatedBy = req.user?.id || null;
    await invoice.save();

    // Auto-sync Student.tuitionStatus across all active invoices for this student
    if (invoice.studentId?._id || invoice.studentId) {
      await recalculateStudentTuitionStatus(invoice.studentId?._id || invoice.studentId);
    }

    await logAudit(req, 'RECORD_PAYMENT', 'tuitionInvoice', invoice._id, {
      amountUsd,
      method,
      financeTransactionId: financeTx._id,
    });
    return sendSuccess(res, invoice, 'Payment recorded & synced to Income & Expense');
  } catch (err) {
    return next(err);
  }
}

export async function voidInvoicePayment(req, res, next) {
  try {
    const invoice = await TuitionInvoice.findOne({ _id: req.params.id, deletedAt: null });
    if (!invoice) return sendError(res, 'Invoice not found', 404);

    const payment = invoice.payments.id(req.params.paymentId);
    if (!payment) return sendError(res, 'Payment record not found', 404);

    const voidedAmount = roundMoney(payment.amountUsd);
    const linkedTxId = payment.financeTransactionId;

    if (linkedTxId) {
      await FinanceTransaction.updateOne(
        { _id: linkedTxId, deletedAt: null },
        {
          $set: {
            status: 'cancelled',
            deletedAt: new Date(),
            updatedBy: req.user?.id || null,
          },
        }
      );
    }

    payment.deleteOne();
    invoice.paidUsd = roundMoney(
      invoice.payments.reduce((sum, p) => sum + roundMoney(p.amountUsd), 0)
    );
    invoice.balanceUsd = roundMoney(Math.max(invoice.totalUsd - invoice.paidUsd, 0));
    invoice.status = computeInvoiceStatus(invoice.totalUsd, invoice.paidUsd, invoice.dueDate, 'unpaid');
    invoice.updatedBy = req.user?.id || null;
    await invoice.save();

    if (invoice.studentId) {
      await recalculateStudentTuitionStatus(invoice.studentId);
    }

    await logAudit(req, 'VOID_PAYMENT', 'tuitionInvoice', invoice._id, {
      paymentId: req.params.paymentId,
      voidedAmount,
      financeTransactionId: linkedTxId || null,
    });
    return sendSuccess(res, invoice, 'Payment voided & reversed from Income & Expense');
  } catch (err) {
    return next(err);
  }
}

export async function updateInvoiceNotes(req, res, next) {
  try {
    const doc = await TuitionInvoice.findOne({ _id: req.params.id, deletedAt: null });
    if (!doc) return sendError(res, 'Invoice not found', 404);
    doc.notes = String(req.body.notes ?? '').trim();
    doc.updatedBy = req.user?.id || null;
    await doc.save();
    await logAudit(req, 'UPDATE_NOTES', 'tuitionInvoice', doc._id, { notes: doc.notes });
    return sendSuccess(res, { _id: doc._id, notes: doc.notes }, 'Invoice note saved');
  } catch (err) {
    return next(err);
  }
}

export async function deleteInvoice(req, res, next) {
  try {
    const doc = await TuitionInvoice.findOne({ _id: req.params.id, deletedAt: null });
    if (!doc) return sendError(res, 'Invoice not found', 404);

    // Reverse any auto-posted FinanceTransaction income linked to this invoice's payments
    const linkedTxIds = (doc.payments || [])
      .map((p) => p.financeTransactionId)
      .filter(Boolean);
    if (linkedTxIds.length > 0) {
      await FinanceTransaction.updateMany(
        { _id: { $in: linkedTxIds }, deletedAt: null },
        { $set: { status: 'cancelled', deletedAt: new Date(), updatedBy: req.user?.id || null } }
      );
    }

    doc.deletedAt = new Date();
    doc.updatedBy = req.user?.id || null;
    await doc.save();

    if (doc.studentId) {
      await recalculateStudentTuitionStatus(doc.studentId);
    }

    await logAudit(req, 'DELETE', 'tuitionInvoice', doc._id, { reversedTxCount: linkedTxIds.length });
    return sendSuccess(res, null, linkedTxIds.length > 0 ? 'Invoice deleted & linked Finance income reversed' : 'Invoice deleted');
  } catch (err) {
    return next(err);
  }
}

/* ===================================
 * 2. EXAMS, GRADES & REPORT CARDS
 * =================================== */
export async function getScoreSheet(req, res, next) {
  try {
    const { classroomId, subjectId, academicYearId, term = 'midterm', branchId } = req.query;
    const studentFilter = { deletedAt: null };
    if (classroomId && isValidObjectId(classroomId)) studentFilter.classroomId = classroomId;
    if (branchId && isValidObjectId(branchId)) studentFilter.branchId = branchId;

    const students = await Student.find(studentFilter)
      .select('studentCode fullNameEn fullNameKm gradeLevel gradeId classroomId branchId photoUrl')
      .sort({ fullNameEn: 1 })
      .lean();

    const scoreFilter = { deletedAt: null, term: String(term || 'midterm') };
    if (subjectId && isValidObjectId(subjectId)) scoreFilter.subjectId = subjectId;
    if (academicYearId && isValidObjectId(academicYearId)) scoreFilter.academicYearId = academicYearId;
    if (students.length > 0) scoreFilter.studentId = { $in: students.map((s) => s._id) };

    const scores = subjectId ? await StudentScore.find(scoreFilter).lean() : [];
    const scoreMap = new Map(scores.map((sc) => [String(sc.studentId), sc]));

    const rows = students.map((st) => {
      const sc = scoreMap.get(String(st._id));
      return {
        student: st,
        score: sc?.score ?? '',
        maxScore: sc?.maxScore ?? 100,
        letterGrade: sc?.letterGrade ?? '',
        remarks: sc?.remarks ?? '',
        scoreId: sc?._id || null,
      };
    });

    return sendSuccess(res, rows);
  } catch (err) {
    return next(err);
  }
}

export async function saveBulkScores(req, res, next) {
  try {
    const { subjectId, classroomId = null, academicYearId = null, branchId = null, term = 'midterm', maxScore = 100, entries = [] } = req.body;
    if (!isValidObjectId(subjectId)) return sendError(res, 'Please select a valid subject', 400);
    if (!Array.isArray(entries) || entries.length === 0) return sendError(res, 'No score entries provided', 400);

    const safeMax = Math.max(Number(maxScore) || 100, 1);
    let savedCount = 0;

    for (const entry of entries) {
      if (!isValidObjectId(entry.studentId)) continue;
      if (entry.score === '' || entry.score === null || entry.score === undefined) continue;
      const numericScore = Math.min(Math.max(roundMoney(entry.score), 0), safeMax);
      const letterGrade = computeLetterGrade(numericScore, safeMax);

      await StudentScore.findOneAndUpdate(
        {
          studentId: entry.studentId,
          subjectId,
          academicYearId: academicYearId || null,
          term: String(term || 'midterm'),
          deletedAt: null,
        },
        {
          $set: {
            classroomId: classroomId || null,
            branchId: branchId || null,
            score: numericScore,
            maxScore: safeMax,
            letterGrade,
            remarks: String(entry.remarks || '').trim(),
            updatedBy: req.user?.id || null,
          },
          $setOnInsert: {
            createdBy: req.user?.id || null,
          },
        },
        { upsert: true, new: true }
      );
      savedCount += 1;
    }

    await logAudit(req, 'BULK_SAVE_SCORES', 'studentScore', null, { subjectId, term, savedCount });
    return sendSuccess(res, { savedCount }, `Saved ${savedCount} score(s)`);
  } catch (err) {
    return next(err);
  }
}

export async function getStudentReportCard(req, res, next) {
  try {
    const { studentId } = req.params;
    const { term = 'midterm', academicYearId } = req.query;
    if (!isValidObjectId(studentId)) return sendError(res, 'Invalid student ID', 400);

    const student = await Student.findOne({ _id: studentId, deletedAt: null })
      .populate({ path: 'gradeId', match: { deletedAt: null }, select: 'code name' })
      .populate({ path: 'classroomId', match: { deletedAt: null }, select: 'code name' })
      .populate({ path: 'branchId', match: { deletedAt: null }, select: 'code name phone email address logoUrl' })
      .populate({ path: 'academicYearId', match: { deletedAt: null }, select: 'code name' })
      .lean();
    if (!student) return sendError(res, 'Student not found', 404);

    const scoreFilter = { deletedAt: null, studentId: student._id, term: String(term || 'midterm') };
    if (academicYearId && isValidObjectId(academicYearId)) scoreFilter.academicYearId = academicYearId;

    const scores = await StudentScore.find(scoreFilter)
      .populate({ path: 'subjectId', match: { deletedAt: null }, select: 'code name' })
      .lean();

    const totalScore = roundMoney(scores.reduce((s, r) => s + Number(r.score || 0), 0));
    const totalMax = roundMoney(scores.reduce((s, r) => s + Number(r.maxScore || 100), 0));
    const averagePct = totalMax > 0 ? roundMoney((totalScore / totalMax) * 100) : 0;
    const overallGrade = computeLetterGrade(averagePct, 100);

    return sendSuccess(res, {
      student,
      term,
      scores,
      summary: {
        subjectCount: scores.length,
        totalScore,
        totalMax,
        averagePct,
        overallGrade,
        result: averagePct >= 50 ? 'PASS' : 'FAIL',
      },
    });
  } catch (err) {
    return next(err);
  }
}

/* ===================================
 * 3. TEACHER PAYROLL & PAYSLIPS
 * =================================== */
export async function listPayrolls(req, res, next) {
  try {
    const filter = { deletedAt: null };
    if (req.query.month && /^\d{4}-\d{2}$/.test(String(req.query.month))) {
      filter.month = String(req.query.month);
    }
    if (req.query.status) filter.status = String(req.query.status).trim();
    if (req.query.branchId && isValidObjectId(req.query.branchId)) filter.branchId = req.query.branchId;

    const limit = Math.min(Math.max(Number(req.query.limit) || 200, 1), 500);
    const items = await TeacherPayroll.find(filter)
      .sort({ month: -1, createdAt: -1 })
      .limit(limit)
      .populate({ path: 'teacherId', match: { deletedAt: null }, select: 'staffCode fullName position department phone email photoUrl salaryUsd' })
      .populate({ path: 'branchId', match: { deletedAt: null }, select: 'code name phone email address logoUrl' })
      .lean();

    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

export async function generateMonthlyPayroll(req, res, next) {
  try {
    const month = /^\d{4}-\d{2}$/.test(String(req.body.month || ''))
      ? String(req.body.month)
      : new Date().toISOString().slice(0, 7);

    const teacherFilter = { deletedAt: null, isActive: { $ne: false } };
    if (req.body.branchId && isValidObjectId(req.body.branchId)) {
      teacherFilter.branchId = req.body.branchId;
    }

    const teachers = await TeacherStaff.find(teacherFilter).lean();
    const existing = await TeacherPayroll.find({ deletedAt: null, month }).select('teacherId').lean();
    const existingSet = new Set(existing.map((e) => String(e.teacherId)));
    const autoDeductAbsent = Boolean(req.body.autoDeductAbsent);

    // Aggregate TeacherAttendance for this month so HR sees attendance & optional absent deductions
    const attRows = await TeacherAttendance.find({
      deletedAt: null,
      date: { $regex: `^${escapeRegex(month)}-` },
      teacherId: { $in: teachers.map((t) => t._id) },
    })
      .select('teacherId status')
      .lean();

    const attByTeacher = new Map();
    for (const r of attRows) {
      const tid = String(r.teacherId);
      const cur = attByTeacher.get(tid) || { present: 0, late: 0, absent: 0, leave: 0 };
      if (r.status === 'present') cur.present += 1;
      else if (r.status === 'late') cur.late += 1;
      else if (r.status === 'absent') cur.absent += 1;
      else if (r.status === 'leave' || r.status === 'excused') cur.leave += 1;
      attByTeacher.set(tid, cur);
    }

    const payrollDocs = [];
    let skipped = 0;
    for (const tc of teachers) {
      if (existingSet.has(String(tc._id))) {
        skipped += 1;
        continue;
      }
      const base = roundMoney(tc.salaryUsd || 0);
      const att = attByTeacher.get(String(tc._id));
      const deduction =
        autoDeductAbsent && att?.absent > 0 && base > 0
          ? roundMoney((base / 26) * att.absent)
          : 0;
      const net = roundMoney(Math.max(base - deduction, 0));
      const attNote = att
        ? `Attendance (${month}): ${att.present}P · ${att.late}L · ${att.absent}A · ${att.leave} Leave${
            deduction > 0 ? ` (Auto-deducted $${deduction.toFixed(2)} for ${att.absent} absent day(s))` : ''
          }`
        : '';

      payrollDocs.push({
        payrollCode: generateCode('PAY', 5),
        teacherId: tc._id,
        branchId: tc.branchId || null,
        month,
        baseSalaryUsd: base,
        bonusUsd: 0,
        deductionUsd: deduction,
        netPayUsd: net,
        status: 'draft',
        notes: attNote,
        createdBy: req.user?.id || null,
      });
    }

    if (payrollDocs.length > 0) {
      await TeacherPayroll.insertMany(payrollDocs);
    }
    const created = payrollDocs.length;

    await logAudit(req, 'GENERATE_PAYROLL', 'teacherPayroll', null, { month, created, skipped });
    return sendSuccess(res, { created, skipped }, `Generated ${created} payroll slip(s), skipped ${skipped}`);
  } catch (err) {
    return next(err);
  }
}

export async function updatePayroll(req, res, next) {
  try {
    const doc = await TeacherPayroll.findOne({ _id: req.params.id, deletedAt: null });
    if (!doc) return sendError(res, 'Payroll slip not found', 404);
    if (doc.status === 'paid') return sendError(res, 'Cannot edit a paid payroll slip', 400);

    if (req.body.baseSalaryUsd !== undefined) doc.baseSalaryUsd = Math.max(roundMoney(req.body.baseSalaryUsd), 0);
    if (req.body.bonusUsd !== undefined) doc.bonusUsd = Math.max(roundMoney(req.body.bonusUsd), 0);
    if (req.body.deductionUsd !== undefined) doc.deductionUsd = Math.max(roundMoney(req.body.deductionUsd), 0);
    if (req.body.paymentMethod) doc.paymentMethod = req.body.paymentMethod;
    if (req.body.notes !== undefined) doc.notes = String(req.body.notes || '').trim();
    doc.netPayUsd = roundMoney(Math.max(doc.baseSalaryUsd + doc.bonusUsd - doc.deductionUsd, 0));
    doc.updatedBy = req.user?.id || null;
    await doc.save();

    return sendSuccess(res, doc, 'Payroll slip updated');
  } catch (err) {
    return next(err);
  }
}

export async function markPayrollPaid(req, res, next) {
  try {
    const doc = await TeacherPayroll.findOne({ _id: req.params.id, deletedAt: null }).populate(
      'teacherId',
      'staffCode fullName'
    );
    if (!doc) return sendError(res, 'Payroll slip not found', 404);
    if (doc.status === 'paid') return sendError(res, 'Payroll slip is already paid', 400);

    const paidAt = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.paidAt || ''))
      ? String(req.body.paidAt)
      : new Date().toISOString().slice(0, 10);
    const paymentMethod = req.body.paymentMethod || doc.paymentMethod || 'aba_bank';

    // Auto-record realized completed salary expense in FinanceTransaction when netPayUsd > 0
    const netAmount = roundMoney(doc.netPayUsd);
    let financeTx = null;
    if (netAmount > 0) {
      financeTx = await FinanceTransaction.create({
        transactionCode: generateCode('TX', 5),
        type: 'expense',
        category: 'salary',
        title: `Staff Salary — ${doc.teacherId?.fullName?.en || doc.payrollCode} (${doc.month})`,
        description: `Auto-posted from payroll ${doc.payrollCode}`,
        amountUsd: netAmount,
        paymentMethod,
        transactionDate: paidAt,
        branchId: doc.branchId || null,
        teacherId: doc.teacherId?._id || doc.teacherId || null,
        referenceNo: doc.payrollCode,
        status: 'completed',
        createdBy: req.user?.id || null,
      });
    }

    doc.status = 'paid';
    doc.paidAt = paidAt;
    doc.paymentMethod = paymentMethod;
    doc.financeTransactionId = financeTx?._id || null;
    doc.updatedBy = req.user?.id || null;
    await doc.save();

    await logAudit(req, 'PAY_SALARY', 'teacherPayroll', doc._id, {
      netPayUsd: netAmount,
      financeTransactionId: financeTx?._id || null,
    });
    return sendSuccess(res, doc, financeTx ? 'Payroll marked paid & synced to Income & Expense' : 'Payroll marked paid');
  } catch (err) {
    return next(err);
  }
}

export async function voidPaidPayroll(req, res, next) {
  try {
    const doc = await TeacherPayroll.findOne({ _id: req.params.id, deletedAt: null });
    if (!doc) return sendError(res, 'Payroll slip not found', 404);
    if (doc.status !== 'paid') return sendError(res, 'Only paid payroll slips can be voided', 400);

    const linkedTxId = doc.financeTransactionId;
    if (linkedTxId) {
      await FinanceTransaction.updateOne(
        { _id: linkedTxId, deletedAt: null },
        { $set: { status: 'cancelled', deletedAt: new Date(), updatedBy: req.user?.id || null } }
      );
    }

    doc.status = 'draft';
    doc.paidAt = '';
    doc.financeTransactionId = null;
    doc.updatedBy = req.user?.id || null;
    await doc.save();

    await logAudit(req, 'VOID_SALARY', 'teacherPayroll', doc._id, {
      reversedFinanceTransactionId: linkedTxId || null,
    });
    return sendSuccess(res, doc, 'Payroll payment voided & Finance salary expense reversed');
  } catch (err) {
    return next(err);
  }
}

export async function deletePayroll(req, res, next) {
  try {
    const doc = await TeacherPayroll.findOne({ _id: req.params.id, deletedAt: null });
    if (!doc) return sendError(res, 'Payroll slip not found', 404);
    if (doc.status === 'paid') return sendError(res, 'Cannot delete a paid payroll slip', 400);
    doc.deletedAt = new Date();
    await doc.save();
    return sendSuccess(res, null, 'Payroll slip deleted');
  } catch (err) {
    return next(err);
  }
}
