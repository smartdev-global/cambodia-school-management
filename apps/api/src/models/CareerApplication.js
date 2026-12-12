import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const careerApplicationSchema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'CareerJob', required: true, index: true },
    jobTitle: { type: String, trim: true, default: '' },
    applicationCode: { type: String, required: true, unique: true, trim: true, uppercase: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    specialization: { type: String, trim: true, default: '' },
    yearsOfExperience: { type: Number, default: 0, min: 0 },
    skills: [{ type: String, trim: true }],
    portfolioUrl: { type: String, trim: true, default: '' },
    resumeUrl: { type: String, trim: true, default: '' },
    attachments: [
      {
        name: { type: String, trim: true, default: '' },
        url: { type: String, trim: true, required: true },
      },
    ],
    coverLetter: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['submitted', 'screening', 'interview_scheduled', 'demo_teaching', 'offered', 'hired', 'rejected'],
      default: 'submitted',
      index: true,
    },
    interviewDate: { type: Date, default: null },
    adminNotes: { type: String, default: '' },
    convertedTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', default: null },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    ...auditFields,
  },
  { timestamps: true }
);

export const CareerApplication =
  mongoose.models.CareerApplication || mongoose.model('CareerApplication', careerApplicationSchema);
