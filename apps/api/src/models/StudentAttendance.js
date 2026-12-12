import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const studentAttendanceSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', default: null, index: true },
    classroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', default: null, index: true },
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudyShift', default: null },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null, index: true },
    // Stored as YYYY-MM-DD to avoid timezone drift across browsers/servers
    date: { type: String, required: true, trim: true, index: true },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'excused'],
      default: 'present',
      index: true,
    },
    note: { type: String, trim: true, default: '' },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    ...auditFields,
  },
  { timestamps: true }
);

studentAttendanceSchema.index(
  { studentId: 1, date: 1, classroomId: 1, subjectId: 1 },
  { unique: true }
);

export const StudentAttendance = mongoose.model('StudentAttendance', studentAttendanceSchema);
