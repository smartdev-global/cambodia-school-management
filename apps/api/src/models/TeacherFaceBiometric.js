import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

/**
 * Strictly private teacher/staff biometric embedding store.
 * Stores ONLY AES-256-GCM encrypted 128-d face vectors — NEVER raw face photos or video.
 */
const teacherFaceBiometricSchema = new mongoose.Schema(
  {
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', required: true, unique: true, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    descriptorEncrypted: { type: String, required: true }, // ivHex:authTagHex:cipherHex
    sampleCount: { type: Number, default: 1, min: 1, max: 10 },
    consentGivenAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const TeacherFaceBiometric = mongoose.model('TeacherFaceBiometric', teacherFaceBiometricSchema);
