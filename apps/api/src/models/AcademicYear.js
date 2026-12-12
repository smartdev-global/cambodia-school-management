import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const academicYearSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: bilingualString(true),
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed'],
      default: 'upcoming',
      index: true,
    },
    isCurrent: { type: Boolean, default: false, index: true },
    description: bilingualString(false),
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const AcademicYear = mongoose.model('AcademicYear', academicYearSchema);
