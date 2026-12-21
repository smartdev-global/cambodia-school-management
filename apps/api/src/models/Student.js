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
      trim: true,
      default: 'full_day',
    },
    classroom: { type: String, trim: true, default: '' },
    academicYearId: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', default: null, index: true },
    gradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'GradeLevel', default: null, index: true },
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudyShift', default: null, index: true },
    classroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', default: null, index: true },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    subjectIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
    courseStartedAt: { type: String, trim: true, default: '' }, // YYYY-MM-DD reset marker on new course
    courseHistory: [
      {
        subjects: [
          {
            subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null },
            code: { type: String, default: '' },
            nameEn: { type: String, default: '' },
            nameKm: { type: String, default: '' },
          },
        ],
        gradeLabel: { type: String, default: '' },
        classroom: { type: String, default: '' },
        totalSessions: { type: Number, default: 0 },
        usedSessions: { type: Number, default: 0 },
        startedAt: { type: String, default: '' },
        endedAt: { type: String, default: '' },
        note: { type: String, default: '' },
        archivedAt: { type: Date, default: Date.now },
        archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      },
    ],
    promotionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Promotion', default: null },
    discountAmountUsd: { type: Number, default: 0, min: 0 },
    finalTuitionFeeUsd: { type: Number, default: 0, min: 0 },
    assignmentHistory: [
      {
        academicYear: { type: String, default: '' },
        gradeLevel: { type: String, default: '' },
        shiftLabel: { type: String, default: '' },
        classroom: { type: String, default: '' },
        subjectCount: { type: Number, default: 0 },
        assignedAt: { type: Date, default: Date.now },
        assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        note: { type: String, default: '' },
      },
    ],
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
    boundDeviceId: { type: String, trim: true, default: '' },
    boundDeviceLabel: { type: String, trim: true, default: '' },
    ...auditFields,
  },
  { timestamps: true }
);

studentSchema.index({ deletedAt: 1, createdAt: -1 });
studentSchema.index({ deletedAt: 1, branchId: 1, enrollmentStatus: 1 });
studentSchema.index({ deletedAt: 1, tuitionStatus: 1 });
studentSchema.index({ boundDeviceId: 1 });

export const Student = mongoose.model('Student', studentSchema);
