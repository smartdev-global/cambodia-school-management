import mongoose from 'mongoose';
import { bilingualString, seoEmbedded, auditFields, visualBlockSchema } from './_fields.js';

const careerJobSchema = new mongoose.Schema(
  {
    title: bilingualString(true),
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    department: {
      type: String,
      enum: ['stem_robotics', 'coding_ai', 'ict', 'science_math', 'languages', 'administration', 'other'],
      default: 'stem_robotics',
      index: true,
    },
    employmentType: {
      type: String,
      enum: ['full_time', 'part_time', 'contract', 'internship'],
      default: 'full_time',
      index: true,
    },
    experienceLevel: {
      type: String,
      enum: ['entry', 'mid', 'senior', 'lead'],
      default: 'mid',
    },
    location: bilingualString(false),
    salaryRange: { type: String, trim: true, default: '' },
    summary: bilingualString(false),
    description: bilingualString(false),
    contentBlocks: [visualBlockSchema],
    requirements: bilingualString(false),
    techStack: [{ type: String, trim: true }],
    openings: { type: Number, default: 1, min: 1 },
    deadline: { type: Date, default: null },
    coverImage: { type: String, default: '' },
    isFeatured: { type: Boolean, default: false },
    status: { type: String, enum: ['draft', 'published', 'closed'], default: 'draft', index: true },
    publishedAt: { type: Date, default: null },
    seo: seoEmbedded,
    ...auditFields,
  },
  { timestamps: true }
);

export const CareerJob = mongoose.models.CareerJob || mongoose.model('CareerJob', careerJobSchema);
