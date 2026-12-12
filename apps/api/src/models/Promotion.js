import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const promotionSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: bilingualString(true),
    description: bilingualString(false),
    discountType: {
      type: String,
      enum: ['percentage', 'fixed_usd'],
      default: 'percentage',
    },
    discountValue: { type: Number, required: true, min: 0 },
    maxDiscountUsd: { type: Number, default: 0, min: 0 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    usageLimit: { type: Number, default: 0, min: 0 }, // 0 = unlimited
    usedCount: { type: Number, default: 0, min: 0 },
    applicableGradeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'GradeLevel' }],
    applicableBranchIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch' }],
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const Promotion = mongoose.model('Promotion', promotionSchema);
