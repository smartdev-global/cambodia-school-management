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
    academicYear: { type: String, trim: true, default: '2026-2027' },
    programTrack: {
      type: String,
      enum: ['khmer_moeys', 'english_iep', 'bilingual'],
      default: 'bilingual',
    },
    studyShift: {
      type: String,
      enum: ['morning', 'afternoon', 'full_day'],
      default: 'full_day',
    },
    classroom: { type: String, trim: true, default: '' },
    tuitionFeeUsd: { type: Number, default: 0 },
    cambodiaAddress: {
      gpsCoords: { type: String, default: '' },
      provinceCode: { type: String, default: '' },
      provinceName: { km: { type: String, default: '' }, en: { type: String, default: '' } },
      districtCode: { type: String, default: '' },
      districtName: { km: { type: String, default: '' }, en: { type: String, default: '' } },
      communeCode: { type: String, default: '' },
      communeName: { km: { type: String, default: '' }, en: { type: String, default: '' } },
      villageCode: { type: String, default: '' },
      villageName: { km: { type: String, default: '' }, en: { type: String, default: '' } },
      streetDetail: { type: String, default: '' },
      streetKm: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      countryEn: { type: String, default: '' },
      countryKm: { type: String, default: '' },
    },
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
