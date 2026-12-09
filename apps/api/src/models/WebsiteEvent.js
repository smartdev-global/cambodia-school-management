import mongoose from 'mongoose';
import { bilingualString, seoEmbedded, auditFields, visualBlockSchema } from './_fields.js';

const websiteEventSchema = new mongoose.Schema(
  {
    title: bilingualString(true),
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    description: bilingualString(false),
    body: bilingualString(false),
    contentBlocks: [visualBlockSchema],
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, default: null },
    location: bilingualString(false),
    coverImage: { type: String, default: '' },
    seo: seoEmbedded,
    status: { type: String, enum: ['draft', 'published', 'scheduled'], default: 'draft', index: true },
    publishedAt: { type: Date, default: null },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteEvent = mongoose.model('WebsiteEvent', websiteEventSchema);
