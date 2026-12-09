import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websiteBannerSchema = new mongoose.Schema(
  {
    title: bilingualString(true),
    highlightTitle: bilingualString(false),
    tagline: bilingualString(false),
    subtitle: bilingualString(false),
    imageUrl: { type: String, required: true },
    mobileImageUrl: { type: String, default: '' },
    ctaLabel: bilingualString(false),
    ctaUrl: { type: String, default: '' },
    secondaryCtaLabel: bilingualString(false),
    secondaryCtaUrl: { type: String, default: '/about' },
    badgeText: bilingualString(false),
    placement: { type: String, enum: ['hero', 'promo', 'sidebar'], default: 'hero', index: true },
    order: { type: Number, default: 0, index: true },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteBanner = mongoose.model('WebsiteBanner', websiteBannerSchema);
