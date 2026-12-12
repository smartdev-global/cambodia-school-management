import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const certificateSchema = new mongoose.Schema(
  {
    certificateCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    verificationCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    templateId: { type: mongoose.Schema.Types.ObjectId, ref: 'CertificateTemplate', default: null },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', default: null },
    gradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'GradeLevel', default: null },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null },
    type: {
      type: String,
      enum: ['completion', 'achievement', 'stem_robotics', 'attendance', 'honor_roll', 'other'],
      default: 'completion',
      index: true,
    },
    title: bilingualString(true),
    description: bilingualString(false),
    issueDate: { type: Date, default: Date.now },
    signatoryName: { type: String, trim: true, default: '' },
    signatoryTitle: bilingualString(false),
    status: {
      type: String,
      enum: ['issued', 'revoked'],
      default: 'issued',
      index: true,
    },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    ...auditFields,
  },
  { timestamps: true }
);

export const Certificate = mongoose.model('Certificate', certificateSchema);
