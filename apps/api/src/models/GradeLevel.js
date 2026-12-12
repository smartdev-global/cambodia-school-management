import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const gradeLevelSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: bilingualString(true),
    stage: {
      type: String,
      enum: ['kindergarten', 'primary', 'secondary', 'high_school', 'tech_track'],
      default: 'primary',
      index: true,
    },
    order: { type: Number, default: 0 },
    defaultTuitionFeeUsd: { type: Number, default: 0, min: 0 },
    description: bilingualString(false),
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const GradeLevel = mongoose.model('GradeLevel', gradeLevelSchema);
