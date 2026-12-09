import mongoose from 'mongoose';
import { bilingualString, seoEmbedded, auditFields, visualBlockSchema } from './_fields.js';

const websiteContentSchema = new mongoose.Schema(
  {
    title: bilingualString(true),
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    excerpt: bilingualString(false),
    body: bilingualString(false),
    contentBlocks: [visualBlockSchema],
    type: {
      type: String,
      enum: ['article', 'news', 'announcement'],
      default: 'news',
      index: true,
    },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'WebsiteCategory', default: null, index: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    featuredImage: { type: String, default: '' },
    videoUrl: { type: String, default: '' },
    attachments: [
      {
        name: String,
        url: String,
        mimeType: String,
      },
    ],
    seo: seoEmbedded,
    approvalStatus: {
      type: String,
      enum: ['draft', 'pending_review', 'approved', 'rejected'],
      default: 'draft',
      index: true,
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['draft', 'published', 'scheduled'],
      default: 'draft',
      index: true,
    },
    publishedAt: { type: Date, default: null, index: true },
    isFeatured: { type: Boolean, default: false },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteContent = mongoose.model('WebsiteContent', websiteContentSchema);
