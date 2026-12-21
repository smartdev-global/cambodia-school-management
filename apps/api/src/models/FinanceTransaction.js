import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const financeTransactionSchema = new mongoose.Schema(
  {
    transactionCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
      index: true,
    },
    category: { type: String, required: true, trim: true, lowercase: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    amountUsd: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['cash', 'aba_bank', 'wing', 'acleda', 'bakong_khqr', 'card', 'other'],
      default: 'cash',
    },
    // YYYY-MM-DD for timezone-safe filtering and reporting
    transactionDate: { type: String, required: true, trim: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', default: null },
    receiptUrl: { type: String, default: '' },
    referenceNo: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['completed', 'pending', 'cancelled'],
      default: 'completed',
      index: true,
    },
    ...auditFields,
  },
  { timestamps: true }
);

financeTransactionSchema.index({ deletedAt: 1, transactionDate: -1, createdAt: -1 });
financeTransactionSchema.index({ deletedAt: 1, branchId: 1, type: 1, status: 1 });

export const FinanceTransaction = mongoose.model('FinanceTransaction', financeTransactionSchema);
