import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const teacherPayrollSchema = new mongoose.Schema(
  {
    payrollCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    month: { type: String, required: true, trim: true, index: true }, // YYYY-MM
    baseSalaryUsd: { type: Number, required: true, min: 0, default: 0 },
    bonusUsd: { type: Number, min: 0, default: 0 },
    deductionUsd: { type: Number, min: 0, default: 0 },
    netPayUsd: { type: Number, min: 0, default: 0 },
    paymentMethod: {
      type: String,
      enum: ['cash', 'aba_bank', 'wing', 'acleda', 'bakong_khqr', 'card', 'other'],
      default: 'aba_bank',
    },
    status: {
      type: String,
      enum: ['draft', 'paid'],
      default: 'draft',
      index: true,
    },
    paidAt: { type: String, default: '' }, // YYYY-MM-DD
    financeTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'FinanceTransaction', default: null },
    notes: { type: String, trim: true, default: '' },
    ...auditFields,
  },
  { timestamps: true }
);

teacherPayrollSchema.index(
  { teacherId: 1, month: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } }
);

export const TeacherPayroll = mongoose.model('TeacherPayroll', teacherPayrollSchema);
