import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const parentNotificationLogSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null, index: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', default: null, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    eventType: {
      type: String,
      enum: ['check_in', 'check_out', 'late', 'absent', 'announcement'],
      required: true,
      index: true,
    },
    channel: {
      type: String,
      enum: ['in_app', 'telegram', 'sms'],
      default: 'in_app',
    },
    recipient: { type: String, trim: true, default: '' },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['logged', 'sent', 'failed'],
      default: 'logged',
      index: true,
    },
    sentAt: { type: Date, default: Date.now },
    error: { type: String, trim: true, default: '' },
    ...auditFields,
  },
  { timestamps: true }
);

parentNotificationLogSchema.index({ deletedAt: 1, createdAt: -1 });
parentNotificationLogSchema.index({ deletedAt: 1, branchId: 1, createdAt: -1 });

export const ParentNotificationLog = mongoose.model('ParentNotificationLog', parentNotificationLogSchema);
