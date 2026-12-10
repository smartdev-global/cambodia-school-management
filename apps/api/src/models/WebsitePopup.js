import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websitePopupSchema = new mongoose.Schema(
  {
    title: bilingualString(false),
    targetSection: { type: String, trim: true, default: '*' }, // '*' = All Pages, '/' = Homepage, '/about', '/programs', etc.
    imageUrl: { type: String, required: true, trim: true },
    linkType: { type: String, enum: ['external', 'internal'], default: 'internal' },
    contentType: {
      type: String,
      enum: ['page', 'news', 'event', 'form', 'custom'],
      default: 'page',
    },
    targetItemSlug: { type: String, trim: true, default: '' },
    jumpUrl: { type: String, trim: true, default: '' },
    ctaLabel: bilingualString(false),
    showOncePerSession: { type: Boolean, default: true },
    order: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsitePopup = mongoose.model('WebsitePopup', websitePopupSchema);
