import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websiteBannerSchema = new mongoose.Schema(
  {
    title: bilingualString(true),
    subtitle: bilingualString(false),
    imageUrl: { type: String, required: true },
    ctaLabel: bilingualString(false),
    ctaUrl: { type: String, default: '' },
    placement: { type: String, enum: ['hero', 'promo', 'sidebar'], default: 'hero', index: true },
    order: { type: Number, default: 0, index: true },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteBanner = mongoose.model('WebsiteBanner', websiteBannerSchema);
