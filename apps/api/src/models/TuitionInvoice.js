import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const invoiceItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    feeType: {
      type: String,
      enum: ['monthly', 'course', 'semester', 'other'],
      default: 'monthly',
    },
    amountUsd: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoicePaymentSchema = new mongoose.Schema(
  {
    amountUsd: { type: Number, required: true, min: 0.01 },
    method: {
      type: String,
      enum: ['cash', 'aba_bank', 'wing', 'acleda', 'bakong_khqr', 'card', 'other'],
      default: 'aba_bank',
    },
    paidAt: { type: String, required: true }, // YYYY-MM-DD
    referenceNo: { type: String, trim: true, default: '' },
    financeTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'FinanceTransaction', default: null },
    notes: { type: String, trim: true, default: '' },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: true, timestamps: true }
);

const tuitionInvoiceSchema = new mongoose.Schema(
  {
    invoiceCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', default: null },
    gradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'GradeLevel', default: null },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null },
    promotionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Promotion', default: null },
    billingMonth: { type: String, required: true, trim: true, index: true }, // YYYY-MM
    dueDate: { type: String, required: true, trim: true }, // YYYY-MM-DD
    items: { type: [invoiceItemSchema], default: [] },
    subtotalUsd: { type: Number, required: true, min: 0, default: 0 },
    discountType: { type: String, enum: ['fixed', 'percentage'], default: 'fixed' },
    discountValue: { type: Number, min: 0, default: 0 },
    discountUsd: { type: Number, min: 0, default: 0 },
    totalUsd: { type: Number, required: true, min: 0, default: 0 },
    paidUsd: { type: Number, min: 0, default: 0 },
    balanceUsd: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ['unpaid', 'partial', 'paid', 'overdue', 'cancelled'],
      default: 'unpaid',
      index: true,
    },
    payments: { type: [invoicePaymentSchema], default: [] },
    notes: { type: String, trim: true, default: '' },
    ...auditFields,
  },
  { timestamps: true }
);

tuitionInvoiceSchema.index({ deletedAt: 1, billingMonth: -1, createdAt: -1 });
tuitionInvoiceSchema.index({ deletedAt: 1, billingMonth: 1, status: 1 });
tuitionInvoiceSchema.index({ deletedAt: 1, studentId: 1, billingMonth: 1 });

export const TuitionInvoice = mongoose.model('TuitionInvoice', tuitionInvoiceSchema);
