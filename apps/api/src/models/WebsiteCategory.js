import mongoose from 'mongoose';
import { bilingualString, seoEmbedded, auditFields } from './_fields.js';

const websiteCategorySchema = new mongoose.Schema(
  {
    name: bilingualString(true),
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    description: bilingualString(false),
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'WebsiteCategory', default: null, index: true },
    imageUrl: { type: String, default: '' },
    order: { type: Number, default: 0, index: true },
    seo: seoEmbedded,
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteCategory = mongoose.model('WebsiteCategory', websiteCategorySchema);
