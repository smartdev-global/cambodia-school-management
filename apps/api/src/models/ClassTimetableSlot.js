import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const classTimetableSlotSchema = new mongoose.Schema(
  {
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', default: null, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    classroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true, index: true },
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudyShift', default: null, index: true },
    gradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'GradeLevel', default: null },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', default: null, index: true },
    dayOfWeek: {
      type: String,
      enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      required: true,
      index: true,
    },
    startTime: { type: String, required: true, trim: true }, // HH:MM (24h)
    endTime: { type: String, required: true, trim: true },   // HH:MM (24h)
    color: { type: String, trim: true, default: '#0a2558' },
    note: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const ClassTimetableSlot = mongoose.model('ClassTimetableSlot', classTimetableSlotSchema);
