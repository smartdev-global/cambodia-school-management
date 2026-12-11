import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websiteMediaSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    cloudinaryPublicId: { type: String, default: '' },
    resourceType: { type: String, default: '' },
    alt: bilingualString(false),
    folder: { type: String, default: 'general', index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteMedia = mongoose.model('WebsiteMedia', websiteMediaSchema);
