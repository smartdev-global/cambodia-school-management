import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const studyShiftSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: bilingualString(true),
    startTime: { type: String, trim: true, default: '' },
    endTime: { type: String, trim: true, default: '' },
    order: { type: Number, default: 0 },
    description: bilingualString(false),
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const StudyShift = mongoose.model('StudyShift', studyShiftSchema);
