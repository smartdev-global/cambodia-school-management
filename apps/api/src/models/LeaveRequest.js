import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const leaveRequestSchema = new mongoose.Schema(
  {
    personType: {
      type: String,
      enum: ['student', 'teacher'],
      required: true,
      index: true,
    },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null, index: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', default: null, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    leaveType: {
      type: String,
      enum: ['sick', 'personal', 'family', 'official', 'other'],
      default: 'sick',
    },
    startDate: { type: String, required: true, trim: true, index: true }, // YYYY-MM-DD
    endDate: { type: String, required: true, trim: true, index: true }, // YYYY-MM-DD
    daysCount: { type: Number, default: 1, min: 1 },
    reason: { type: String, required: true, trim: true, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, trim: true, default: '' },
    ...auditFields,
  },
  { timestamps: true }
);

leaveRequestSchema.index({ deletedAt: 1, createdAt: -1 });
leaveRequestSchema.index({ deletedAt: 1, branchId: 1, status: 1 });

export const LeaveRequest = mongoose.model('LeaveRequest', leaveRequestSchema);
