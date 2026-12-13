import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const subjectSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: bilingualString(true),
    type: {
      type: String,
      enum: ['core', 'elective', 'tech_course', 'language', 'activity'],
      default: 'core',
      index: true,
    },
    hoursPerWeek: { type: Number, default: 2, min: 0 },
    totalSessions: { type: Number, default: 0, min: 0 },
    monthlyFeeUsd: { type: Number, default: 0, min: 0 },
    courseFeeUsd: { type: Number, default: 0, min: 0 },
    semesterFeeUsd: { type: Number, default: 0, min: 0 },
    registrationFeeUsd: { type: Number, default: 0, min: 0 },
    gradeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'GradeLevel' }],
    defaultTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', default: null },
    description: bilingualString(false),
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const Subject = mongoose.model('Subject', subjectSchema);
