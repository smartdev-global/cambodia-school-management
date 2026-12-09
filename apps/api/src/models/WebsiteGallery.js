import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websiteGallerySchema = new mongoose.Schema(
  {
    title: bilingualString(true),
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    description: bilingualString(false),
    type: { type: String, enum: ['photo', 'video'], default: 'photo', index: true },
    coverImage: { type: String, default: '' },
    order: { type: Number, default: 0 },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteGallery = mongoose.model('WebsiteGallery', websiteGallerySchema);
