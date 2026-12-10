import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const websiteInquirySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['contact', 'admission', 'custom'], default: 'contact', index: true },
    formSlug: { type: String, trim: true, lowercase: true, default: '', index: true },
    formTitle: { type: String, trim: true, default: '' },
    fullName: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    subject: { type: String, trim: true, default: '' },
    message: { type: String, trim: true, default: '' },
    studentName: { type: String, trim: true, default: '' },
    gradeApplying: { type: String, trim: true, default: '' },
    applicationCode: { type: String, trim: true, uppercase: true, default: '', index: true },
    reviewStatus: {
      type: String,
      enum: ['submitted', 'under_review', 'interview_scheduled', 'approved', 'waitlisted', 'rejected'],
      default: 'submitted',
      index: true,
    },
    interviewDate: { type: Date, default: null },
    enrollmentDetails: { type: mongoose.Schema.Types.Mixed, default: null },
    convertedStudentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null },
    convertedStudentCode: { type: String, trim: true, default: '' },
    responses: { type: mongoose.Schema.Types.Mixed, default: [] },
    status: { type: String, enum: ['new', 'in_progress', 'resolved'], default: 'new', index: true },
    adminNotes: { type: String, default: '' },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteInquiry = mongoose.model('WebsiteInquiry', websiteInquirySchema);
