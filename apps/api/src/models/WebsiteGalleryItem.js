import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websiteGalleryItemSchema = new mongoose.Schema(
  {
    galleryId: { type: mongoose.Schema.Types.ObjectId, ref: 'WebsiteGallery', required: true, index: true },
    mediaUrl: { type: String, default: '' },
    videoEmbedUrl: { type: String, default: '' },
    caption: bilingualString(false),
    order: { type: Number, default: 0, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteGalleryItem = mongoose.model('WebsiteGalleryItem', websiteGalleryItemSchema);
