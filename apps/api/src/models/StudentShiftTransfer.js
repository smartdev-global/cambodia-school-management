import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const studentShiftTransferSchema = new mongoose.Schema(
  {
    transferCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    fromShiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudyShift', default: null },
    fromShiftLabel: { type: String, trim: true, default: '' },
    toShiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudyShift', default: null },
    toShiftLabel: { type: String, trim: true, default: '' },
    customDays: { type: String, trim: true, default: '' },
    customStartTime: { type: String, trim: true, default: '' },
    customEndTime: { type: String, trim: true, default: '' },
    fromClassroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', default: null },
    fromClassroomLabel: { type: String, trim: true, default: '' },
    toClassroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', default: null },
    toClassroomLabel: { type: String, trim: true, default: '' },
    effectiveDate: { type: String, required: true, trim: true }, // YYYY-MM-DD
    reason: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['pending', 'completed', 'rejected'],
      default: 'pending',
      index: true,
    },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    processedAt: { type: Date, default: null },
    ...auditFields,
  },
  { timestamps: true }
);

studentShiftTransferSchema.index({ deletedAt: 1, createdAt: -1 });
studentShiftTransferSchema.index({ deletedAt: 1, studentId: 1, createdAt: -1 });

export const StudentShiftTransfer = mongoose.model('StudentShiftTransfer', studentShiftTransferSchema);
