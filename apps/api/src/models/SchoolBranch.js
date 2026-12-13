import mongoose from 'mongoose';
import { bilingualString, auditFields } from './_fields.js';

const schoolBranchSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: bilingualString(true),
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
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
    googleMapUrl: { type: String, trim: true, default: '' },
    qrToken: { type: String, trim: true, default: '' },
    gpsRadiusMeters: { type: Number, default: 150, min: 20, max: 2000 },
    teacherStartTime: { type: String, trim: true, default: '07:30' },
    graceMinutes: { type: Number, default: 15, min: 0, max: 120 },
    managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStaff', default: null },
    logoUrl: { type: String, default: '' },
    isMain: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    ...auditFields,
  },
  { timestamps: true }
);

export const SchoolBranch = mongoose.model('SchoolBranch', schoolBranchSchema);
