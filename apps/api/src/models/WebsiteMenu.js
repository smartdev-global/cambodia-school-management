import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websiteMenuSchema = new mongoose.Schema(
  {
    label: bilingualString(true),
    location: { type: String, enum: ['header', 'footer', 'footer_explore'], default: 'header', index: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'WebsiteMenu', default: null, index: true },
    linkType: {
      type: String,
      enum: ['internal_page', 'category', 'custom', 'external'],
      default: 'custom',
    },
    targetPageId: { type: mongoose.Schema.Types.ObjectId, ref: 'WebsitePage', default: null },
    targetCategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'WebsiteCategory', default: null },
    url: { type: String, trim: true, default: '/' },
    bannerImage: { type: String, default: '' },
    openInNewTab: { type: Boolean, default: false },
    order: { type: Number, default: 0, index: true },
    isVisible: { type: Boolean, default: true },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteMenu = mongoose.model('WebsiteMenu', websiteMenuSchema);
