import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const studentScoreSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    classroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', default: null, index: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    gradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'GradeLevel', default: null, index: true },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', default: null, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    term: {
      type: String,
      required: true,
      trim: true,
      default: 'midterm',
      index: true,
    }, // monthly_1..monthly_12, midterm, final, semester_1, semester_2
    score: { type: Number, required: true, min: 0 },
    maxScore: { type: Number, default: 100, min: 1 },
    letterGrade: { type: String, trim: true, uppercase: true, default: 'F' },
    remarks: { type: String, trim: true, default: '' },
    ...auditFields,
  },
  { timestamps: true }
);

studentScoreSchema.index(
  { studentId: 1, subjectId: 1, academicYearId: 1, term: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } }
);

export const StudentScore = mongoose.model('StudentScore', studentScoreSchema);
