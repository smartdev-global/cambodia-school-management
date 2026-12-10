import mongoose from 'mongoose';

export const bilingualString = (required = false) => ({
  km: { type: String, trim: true, default: '', required },
  en: { type: String, trim: true, default: '', required },
});

export const seoEmbedded = {
  metaTitle: bilingualString(false),
  metaDescription: bilingualString(false),
  keywords: [{ type: String, trim: true }],
  ogImage: { type: String, default: '' },
  canonicalUrl: { type: String, default: '' },
  noIndex: { type: Boolean, default: false },
};

export const auditFields = {
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  deletedAt: { type: Date, default: null, index: true },
};

export const visualBlockSchema = new mongoose.Schema(
  {
    id: { type: String, default: '' },
    type: { type: String, default: 'content' },
    textEn: { type: String, default: '' },
    textKm: { type: String, default: '' },
    bodyEn: { type: String, default: '' },
    bodyKm: { type: String, default: '' },
    subtitleEn: { type: String, default: '' },
    subtitleKm: { type: String, default: '' },
    align: { type: String, default: 'left' },
    preset: { type: String, default: 'none' },
    color: { type: String, default: '' },
    bgColor: { type: String, default: '' },
    accentBarColor: { type: String, default: '' },
    containerMode: { type: String, default: 'normal' },
    fontSize: { type: String, default: '' },
    lineHeight: { type: String, default: '' },
    letterSpacing: { type: String, default: '' },
    bold: { type: Boolean, default: false },
    italic: { type: Boolean, default: false },
    underline: { type: Boolean, default: false },
    strikethrough: { type: Boolean, default: false },
    marginTop: { type: Number, default: 0 },
    marginBottom: { type: Number, default: 8 },
    marginLeft: { type: Number, default: 0 },
    marginRight: { type: Number, default: 0 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    url: { type: String, default: '' },
    columns: { type: Number, default: 3 },
    cardAlign: { type: String, default: 'left' },
    mediaPosition: { type: String, default: 'left' },
    items: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { _id: false }
);
