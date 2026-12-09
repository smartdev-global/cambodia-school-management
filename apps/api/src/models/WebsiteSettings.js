import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const websiteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    schoolName: bilingualString(true),
    tagline: bilingualString(false),
    logoUrl: { type: String, default: '' },
    faviconUrl: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: bilingualString(false),
    workingHours: bilingualString(false),
    mapEmbedUrl: { type: String, default: '' },
    socialLinks: {
      facebook: { type: String, default: '' },
      telegram: { type: String, default: '' },
      youtube: { type: String, default: '' },
      tiktok: { type: String, default: '' },
    },
    footerDescription: bilingualString(false),
    copyrightText: bilingualString(false),
    defaultLanguage: { type: String, enum: ['km', 'en'], default: 'km' },
    maintenanceMode: { type: Boolean, default: false },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteSettings = mongoose.model('WebsiteSettings', websiteSettingsSchema);
