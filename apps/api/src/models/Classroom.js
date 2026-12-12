import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const classroomSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: bilingualString(true),
    roomNumber: { type: String, trim: true, default: '' },
    building: { type: String, trim: true, default: '' },
    floor: { type: String, trim: true, default: '' },
    capacity: { type: Number, default: 30, min: 1 },
    roomType: {
      type: String,
      enum: ['standard', 'science_lab', 'robotics_lab', 'computer_lab', 'library', 'other'],
      default: 'standard',
      index: true,
    },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', default: null, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    gradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'GradeLevel', default: null, index: true },
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudyShift', default: null, index: true },
    homeroomTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', default: null },
    description: bilingualString(false),
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const Classroom = mongoose.model('Classroom', classroomSchema);
