import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const certificateTemplateSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: bilingualString(true),
    primaryColor: { type: String, trim: true, default: '#0a2558' },
    accentColor: { type: String, trim: true, default: '#d4af37' },
    tagline: bilingualString(false),
    defaultTitle: bilingualString(false),
    defaultDescription: bilingualString(false),
    layoutStyle: {
      type: String,
      enum: ['ribbon', 'classic_frame', 'modern_minimal', 'custom_frame'],
      default: 'ribbon',
    },
    fontStyle: {
      type: String,
      enum: ['classic_serif', 'modern_sans', 'academic'],
      default: 'classic_serif',
    },
    backgroundPattern: {
      type: String,
      enum: ['dots', 'grid', 'none'],
      default: 'dots',
    },
    backgroundOpacity: { type: Number, default: 100, min: 10, max: 100 },
    introText: { type: String, trim: true, default: 'This is to certify that' },
    completionText: { type: String, trim: true, default: 'has successfully completed the course' },
    coursePrefix: { type: String, trim: true, default: '</>' },
    backgroundImageUrl: { type: String, default: '' },
    frameImageUrl: { type: String, default: '' },
    frameInsetPx: { type: Number, default: 0, min: 0, max: 40 },
    framePadding: {
      top: { type: Number, default: 28, min: 0, max: 140 },
      right: { type: Number, default: 44, min: 0, max: 140 },
      bottom: { type: Number, default: 36, min: 0, max: 140 },
      left: { type: Number, default: 44, min: 0, max: 140 },
    },
    contentScale: { type: Number, default: 100, min: 75, max: 115 },
    contentGap: { type: String, enum: ['compact', 'normal', 'spacious'], default: 'normal' },
    verifyPosition: {
      type: String,
      enum: ['top-right', 'top-left', 'bottom-right', 'bottom-left'],
      default: 'top-right',
    },
    signatureImageUrl: { type: String, default: '' },
    showLogo: { type: Boolean, default: true },
    showTagline: { type: Boolean, default: true },
    showSeal: { type: Boolean, default: true },
    showVerifyCode: { type: Boolean, default: true },
    showSessions: { type: Boolean, default: true },
    sealPosition: { type: String, enum: ['left', 'center', 'right'], default: 'left' },
    dualSignatory: { type: Boolean, default: false },
    signatory2Label: { type: String, trim: true, default: 'Lead Instructor' },
    signature2ImageUrl: { type: String, default: '' },
    isDefault: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const CertificateTemplate = mongoose.model('CertificateTemplate', certificateTemplateSchema);
