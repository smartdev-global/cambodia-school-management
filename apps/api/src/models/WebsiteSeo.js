import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websiteSeoSchema = new mongoose.Schema(
  {
    routeKey: { type: String, required: true, unique: true, trim: true, lowercase: true },
    metaTitle: bilingualString(false),
    metaDescription: bilingualString(false),
    keywords: [{ type: String, trim: true }],
    ogImage: { type: String, default: '' },
    canonicalUrl: { type: String, default: '' },
    noIndex: { type: Boolean, default: false },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteSeo = mongoose.model('WebsiteSeo', websiteSeoSchema);
