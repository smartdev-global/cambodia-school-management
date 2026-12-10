import mongoose from 'mongoose';
import { bilingualString, seoEmbedded, auditFields, visualBlockSchema } from './_fields.js';

const pageSectionBlockSchema = new mongoose.Schema(
  {
    type: { type: String, default: 'rich_text' },
    title: bilingualString(false),
    body: bilingualString(false),
    imageUrl: { type: String, default: '' },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const websitePageSchema = new mongoose.Schema(
  {
    title: bilingualString(true),
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    excerpt: bilingualString(false),
    content: bilingualString(false),
    contentBlocks: [visualBlockSchema],
    featuredImage: { type: String, default: '' },
    bannerImage: { type: String, default: '' },
    template: {
      type: String,
      enum: [
        'default',
        'about',
        'mission_vision',
        'principal_message',
        'program',
        'admissions',
        'tuition_fees',
        'facilities',
        'faq',
        'contact',
      ],
      default: 'default',
    },
    formSlug: { type: String, trim: true, lowercase: true, default: '' },
    layoutMode: { type: String, enum: ['standard', 'wide', 'landing'], default: 'standard' },
    sections: [pageSectionBlockSchema],
    seo: seoEmbedded,
    status: { type: String, enum: ['draft', 'published', 'scheduled'], default: 'draft', index: true },
    publishedAt: { type: Date, default: null, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsitePage = mongoose.model('WebsitePage', websitePageSchema);
