import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websiteDocumentSchema = new mongoose.Schema(
  {
    title: bilingualString(true),
    description: bilingualString(false),
    category: {
      type: String,
      enum: ['admissions', 'academic', 'policy', 'calendar', 'other'],
      default: 'academic',
      index: true,
    },
    fileUrl: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    mimeType: { type: String, default: 'application/pdf' },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteDocument = mongoose.model('WebsiteDocument', websiteDocumentSchema);
