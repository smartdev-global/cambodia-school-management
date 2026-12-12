import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const workConfirmationSchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    purpose: {
      type: String,
      enum: ['bank_loan', 'visa', 'general', 'government', 'other'],
      default: 'general',
      index: true,
    },
    purposeNote: { type: String, trim: true, default: '' },
    startDate: { type: Date, default: null },
    positionLabel: bilingualString(false),
    employmentType: {
      type: String,
      enum: ['full_time', 'part_time', 'contract', 'volunteer'],
      default: 'full_time',
    },
    includeSalary: { type: Boolean, default: false },
    monthlySalaryUsd: { type: Number, default: 0, min: 0 },
    issueDate: { type: Date, default: Date.now },
    validUntil: { type: Date, default: null },
    signatoryName: { type: String, trim: true, default: '' },
    signatoryTitle: bilingualString(false),
    bodyText: bilingualString(false),
    status: {
      type: String,
      enum: ['draft', 'issued', 'revoked'],
      default: 'issued',
      index: true,
    },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    ...auditFields,
  },
  { timestamps: true }
);

export const WorkConfirmation = mongoose.model('WorkConfirmation', workConfirmationSchema);
