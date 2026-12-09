import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

export const FORM_FIELD_TYPES = [
  'short_text',
  'paragraph',
  'phone',
  'email',
  'single_choice',
  'multiple_choice',
  'dropdown',
  'date',
  'number',
];

const formFieldOptionSchema = new mongoose.Schema(
  {
    value: { type: String, required: true, trim: true },
    label: bilingualString(false),
  },
  { _id: false }
);

const formFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: FORM_FIELD_TYPES, default: 'short_text' },
    label: bilingualString(false),
    placeholder: bilingualString(false),
    required: { type: Boolean, default: false },
    width: { type: String, enum: ['half', 'full'], default: 'half' },
    options: [formFieldOptionSchema],
    sortOrder: { type: Number, default: 0 },
  },
  { _id: false }
);

const websiteFormSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    title: bilingualString(true),
    description: bilingualString(false),
    submitLabel: bilingualString(false),
    successTitle: bilingualString(false),
    successMessage: bilingualString(false),
    inquiryType: { type: String, enum: ['contact', 'admission', 'custom'], default: 'custom' },
    isSystem: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    fields: [formFieldSchema],
    ...auditFields,
  },
  { timestamps: true }
);

export const DEFAULT_FORM_TEMPLATES = {
  contact: {
    slug: 'contact',
    title: { km: 'ផ្ញើសារមកយើងខ្ញុំ', en: 'Send Us a Message' },
    description: {
      km: 'សូមបំពេញព័ត៌មានខាងក្រោម ដើម្បីទាក់ទងមកកាន់សាលារៀនរបស់យើងខ្ញុំ។',
      en: 'Fill out the form below to send a message to our school team.',
    },
    submitLabel: { km: 'ផ្ញើសំណើ', en: 'Submit Inquiry' },
    successTitle: { km: 'សូមអរគុណ! យើងខ្ញុំបានទទួលសំណើរបស់លោកអ្នក។', en: 'Thank you! We received your inquiry.' },
    successMessage: {
      km: 'ក្រុមការងាររបស់យើងខ្ញុំនឹងទាក់ទងទៅលោកអ្នកវិញក្នុងពេលឆាប់ៗ។',
      en: 'Our admissions and support team will contact you shortly.',
    },
    inquiryType: 'contact',
    isSystem: true,
    status: 'active',
    fields: [
      {
        id: 'field_fullName',
        name: 'fullName',
        type: 'short_text',
        label: { km: 'ឈ្មោះពេញ', en: 'Parent / Full Name' },
        placeholder: { km: 'ឈ្មោះពេញ', en: 'Parent / Full Name' },
        required: true,
        width: 'half',
        options: [],
        sortOrder: 0,
      },
      {
        id: 'field_phone',
        name: 'phone',
        type: 'phone',
        label: { km: 'លេខទូរស័ព្ទ', en: 'Phone Number' },
        placeholder: { km: 'លេខទូរស័ព្ទ', en: 'Phone Number' },
        required: true,
        width: 'half',
        options: [],
        sortOrder: 1,
      },
      {
        id: 'field_email',
        name: 'email',
        type: 'email',
        label: { km: 'អ៊ីមែល', en: 'Email Address' },
        placeholder: { km: 'អ៊ីមែល', en: 'Email Address' },
        required: false,
        width: 'half',
        options: [],
        sortOrder: 2,
      },
      {
        id: 'field_subject',
        name: 'subject',
        type: 'short_text',
        label: { km: 'ប្រធានបទ', en: 'Subject' },
        placeholder: { km: 'ប្រធានបទ', en: 'Subject' },
        required: false,
        width: 'half',
        options: [],
        sortOrder: 3,
      },
      {
        id: 'field_message',
        name: 'message',
        type: 'paragraph',
        label: { km: 'សារ ឬសំណួររបស់លោកអ្នក', en: 'Your Message / Questions' },
        placeholder: { km: 'សារ ឬសំណួររបស់លោកអ្នក', en: 'Your Message / Questions' },
        required: true,
        width: 'full',
        options: [],
        sortOrder: 4,
      },
    ],
  },
  admission: {
    slug: 'admission',
    title: { km: 'ទម្រង់ស្នើសុំចុះឈ្មោះចូលរៀន', en: 'Online Admission Inquiry' },
    description: {
      km: 'សូមបំពេញព័ត៌មានសិស្ស និងអាណាព្យាបាលសម្រាប់ការចុះឈ្មោះចូលរៀន។',
      en: 'Complete the admission inquiry form below to register interest for enrollment.',
    },
    submitLabel: { km: 'ផ្ញើសំណើ', en: 'Submit Inquiry' },
    successTitle: { km: 'សូមអរគុណ! យើងខ្ញុំបានទទួលសំណើរបស់លោកអ្នក។', en: 'Thank you! We received your inquiry.' },
    successMessage: {
      km: 'ក្រុមការងារចុះឈ្មោះនឹងទាក់ទងទៅលោកអ្នកវិញក្នុងពេលឆាប់ៗ។',
      en: 'Our admissions and support team will contact you shortly.',
    },
    inquiryType: 'admission',
    isSystem: true,
    status: 'active',
    fields: [
      {
        id: 'field_fullName',
        name: 'fullName',
        type: 'short_text',
        label: { km: 'ឈ្មោះពេញ', en: 'Parent / Full Name' },
        placeholder: { km: 'ឈ្មោះពេញ', en: 'Parent / Full Name' },
        required: true,
        width: 'half',
        options: [],
        sortOrder: 0,
      },
      {
        id: 'field_phone',
        name: 'phone',
        type: 'phone',
        label: { km: 'លេខទូរស័ព្ទ', en: 'Phone Number' },
        placeholder: { km: 'លេខទូរស័ព្ទ', en: 'Phone Number' },
        required: true,
        width: 'half',
        options: [],
        sortOrder: 1,
      },
      {
        id: 'field_email',
        name: 'email',
        type: 'email',
        label: { km: 'អ៊ីមែល', en: 'Email Address' },
        placeholder: { km: 'អ៊ីមែល', en: 'Email Address' },
        required: false,
        width: 'half',
        options: [],
        sortOrder: 2,
      },
      {
        id: 'field_gradeApplying',
        name: 'gradeApplying',
        type: 'short_text',
        label: { km: 'កម្រិតថ្នាក់', en: 'Grade Applying For' },
        placeholder: { km: 'កម្រិតថ្នាក់ (ឧ. ថ្នាក់ទី ១)', en: 'Grade Applying For (e.g. Grade 1)' },
        required: false,
        width: 'half',
        options: [],
        sortOrder: 3,
      },
      {
        id: 'field_studentName',
        name: 'studentName',
        type: 'short_text',
        label: { km: 'ឈ្មោះសិស្ស', en: 'Student Name' },
        placeholder: { km: 'ឈ្មោះសិស្ស', en: 'Student Name' },
        required: false,
        width: 'full',
        options: [],
        sortOrder: 4,
      },
      {
        id: 'field_message',
        name: 'message',
        type: 'paragraph',
        label: { km: 'សារ ឬសំណួររបស់លោកអ្នក', en: 'Your Message / Questions' },
        placeholder: { km: 'សារ ឬសំណួររបស់លោកអ្នក', en: 'Your Message / Questions' },
        required: true,
        width: 'full',
        options: [],
        sortOrder: 5,
      },
    ],
  },
};

export const WebsiteForm = mongoose.model('WebsiteForm', websiteFormSchema);
