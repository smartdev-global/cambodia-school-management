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
    cambodiaAddress: {
      gpsCoords: { type: String, default: '' },
      provinceCode: { type: String, default: '' },
      provinceName: { km: { type: String, default: '' }, en: { type: String, default: '' } },
      districtCode: { type: String, default: '' },
      districtName: { km: { type: String, default: '' }, en: { type: String, default: '' } },
      communeCode: { type: String, default: '' },
      communeName: { km: { type: String, default: '' }, en: { type: String, default: '' } },
      villageCode: { type: String, default: '' },
      villageName: { km: { type: String, default: '' }, en: { type: String, default: '' } },
      streetDetail: { type: String, default: '' },
      streetKm: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      countryEn: { type: String, default: '' },
      countryKm: { type: String, default: '' },
    },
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
    footerQuickLinksTitle: bilingualString(false),
    footerExploreTitle: bilingualString(false),
    footerContactTitle: bilingualString(false),
    maintenanceMessage: bilingualString(false),
    headerCtaLabel: bilingualString(false),
    headerCtaUrl: { type: String, trim: true, default: '/admissions' },
    defaultLanguage: { type: String, enum: ['km', 'en'], default: 'km' },
    maintenanceMode: { type: Boolean, default: false },
    theme: {
      preset: { type: String, default: 'navy-gold' },
      template: { type: String, enum: ['modern', 'classic', 'minimal'], default: 'modern' },
      headerStyle: { type: String, enum: ['light', 'brand', 'glass'], default: 'light' },
      primaryColor: { type: String, default: '#0a2558' },
      secondaryColor: { type: String, default: '#1d6ef5' },
      accentColor: { type: String, default: '#facc15' },
      pageBgColor: { type: String, default: '#f8fafc' },
      pageBgImage: { type: String, default: '' },
      cardRadius: { type: String, enum: ['rounded-xl', 'rounded-2xl', 'rounded-3xl'], default: 'rounded-2xl' },
    },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsiteSettings = mongoose.model('WebsiteSettings', websiteSettingsSchema);
