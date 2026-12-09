import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

// Strictly private school record - never exposed via public APIs
const studentSchema = new mongoose.Schema(
  {
    studentCode: { type: String, required: true, unique: true, trim: true },
    fullNameKm: { type: String, required: true, trim: true },
    fullNameEn: { type: String, required: true, trim: true },
    gender: { type: String, enum: ['male', 'female', 'other'], default: 'female' },
    dateOfBirth: { type: Date, default: null },
    gradeLevel: { type: String, required: true, trim: true },
    guardianName: { type: String, required: true, trim: true },
    guardianPhone: { type: String, required: true, trim: true },
    tuitionStatus: { type: String, enum: ['paid', 'partial', 'unpaid'], default: 'unpaid' },
    enrollmentStatus: { type: String, enum: ['active', 'graduated', 'withdrawn'], default: 'active' },
    photoUrl: { type: String, default: '' },
    ...auditFields,
  },
  { timestamps: true }
);

export const Student = mongoose.model('Student', studentSchema);
