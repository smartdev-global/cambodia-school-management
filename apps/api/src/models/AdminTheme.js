import mongoose from 'mongoose';
import { auditFields } from './_fields.js';

const adminThemeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 80 },
    description: { type: String, trim: true, default: '', maxlength: 300 },
    primaryColor: { type: String, required: true, trim: true, default: '#2563EB' },
    accentColor: { type: String, required: true, trim: true, default: '#3B82F6' },
    mode: { type: String, enum: ['light', 'dark'], default: 'light' },
    cornerRadius: { type: String, enum: ['4px', '8px', '12px', '16px'], default: '8px' },
    fontFamily: {
      type: String,
      enum: ['Plus Jakarta Sans', 'Inter', 'System UI', 'Noto Sans Khmer'],
      default: 'Plus Jakarta Sans',
    },
    contrastPreset: { type: String, enum: ['aa', 'aaa'], default: 'aa' },
    borderOpacity: { type: Number, min: 20, max: 100, default: 100 },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    isApplied: { type: Boolean, default: false },
    ...auditFields,
  },
  { timestamps: true }
);

export const AdminTheme = mongoose.model('AdminTheme', adminThemeSchema);
