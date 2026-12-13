import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const teacherAttendanceSchema = new mongoose.Schema(
  {
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    // YYYY-MM-DD to avoid timezone drift across browsers/servers
    date: { type: String, required: true, trim: true, index: true },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'excused', 'leave'],
      default: 'present',
      index: true,
    },
    checkInTime: { type: String, trim: true, default: '' }, // HH:mm
    checkOutTime: { type: String, trim: true, default: '' }, // HH:mm
    source: {
      type: String,
      enum: ['manual', 'qr_gps', 'face_ai'],
      default: 'manual',
    },
    matchConfidence: { type: Number, default: null },
    checkInGps: { type: String, trim: true, default: '' },
    checkInDistanceM: { type: Number, default: null },
    deviceId: { type: String, trim: true, default: '', index: true },
    deviceLabel: { type: String, trim: true, default: '' },
    note: { type: String, trim: true, default: '' },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    ...auditFields,
  },
  { timestamps: true }
);

teacherAttendanceSchema.index(
  { teacherId: 1, date: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } }
);

export const TeacherAttendance = mongoose.model('TeacherAttendance', teacherAttendanceSchema);
