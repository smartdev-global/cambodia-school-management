import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const teacherStaffSchema = new mongoose.Schema(
  {
    staffCode: { type: String, required: true, unique: true, trim: true },
    fullName: bilingualString(true),
    position: bilingualString(true),
    department: {
      type: String,
      enum: ['leadership', 'kindergarten', 'primary', 'secondary', 'high_school', 'administration'],
      default: 'primary',
      index: true,
    },
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolBranch', default: null, index: true },
    bio: bilingualString(false),
    qualifications: bilingualString(false),
    photoUrl: { type: String, default: '' },
    boundDeviceId: { type: String, trim: true, default: '' },
    boundDeviceLabel: { type: String, trim: true, default: '' },
    // Private fields: NEVER projected in public APIs
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    salaryUsd: { type: Number, default: 0 },
    isPublicApproved: { type: Boolean, default: false, index: true },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const TeacherStaff = mongoose.model('TeacherStaff', teacherStaffSchema);
