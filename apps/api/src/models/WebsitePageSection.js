import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

export const HOMEPAGE_SECTION_TYPES = [
  'hero_banner',
  'welcome_message',
  'about_school',
  'mission_vision',
  'academic_programs',
  'school_facilities',
  'why_choose_us',
  'latest_news',
  'upcoming_events',
  'gallery',
  'testimonials',
  'partners',
  'contact_info',
  'custom_cards',
];

const layoutSchema = new mongoose.Schema(
  {
    columns: { type: Number, enum: [1, 2, 3, 4], default: 3 },
    headerAlign: { type: String, enum: ['left', 'center', 'right'], default: 'center' },
    cardAlign: { type: String, enum: ['left', 'center', 'right'], default: 'left' },
    justifyCards: { type: String, enum: ['left', 'center', 'right'], default: 'left' },
  },
  { _id: false }
);

const styleSchema = new mongoose.Schema(
  {
    bold: { type: Boolean, default: false },
    italic: { type: Boolean, default: false },
    underline: { type: Boolean, default: false },
    strikethrough: { type: Boolean, default: false },
    fontSize: { type: String, default: '' },
    lineHeight: { type: String, default: '' },
    letterSpacing: { type: String, default: '' },
    textColor: { type: String, default: '' },
    textAlign: { type: String, enum: ['', 'left', 'center', 'right', 'justify'], default: '' },
    bgFill: { type: String, default: '' },
    accentBarColor: { type: String, default: '' },
    paddingTop: { type: Number, default: 0 },
    paddingBottom: { type: Number, default: 0 },
    paddingLeft: { type: Number, default: 0 },
    paddingRight: { type: Number, default: 0 },
    heightPx: { type: Number, default: 0 },
    widthPx: { type: Number, default: 0 },
  },
  { _id: false }
);

const websitePageSectionSchema = new mongoose.Schema(
  {
    sectionType: { type: String, enum: HOMEPAGE_SECTION_TYPES, required: true, index: true },
    title: bilingualString(false),
    subtitle: bilingualString(false),
    description: bilingualString(false),
    imageUrl: { type: String, default: '' },
    ctaLabel: bilingualString(false),
    ctaUrl: { type: String, default: '' },
    layout: { type: layoutSchema, default: () => ({}) },
    style: { type: styleSchema, default: () => ({}) },
    items: { type: mongoose.Schema.Types.Mixed, default: [] },
    order: { type: Number, default: 0, index: true },
    isVisible: { type: Boolean, default: true },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const WebsitePageSection = mongoose.model('WebsitePageSection', websitePageSectionSchema);
