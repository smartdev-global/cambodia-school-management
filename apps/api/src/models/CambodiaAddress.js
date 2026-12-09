import mongoose from 'mongoose';

const cambodiaAddressSchema = new mongoose.Schema(
  {
    province_code: { type: String, required: true, trim: true, index: true },
    province_kh: { type: String, default: '', trim: true },
    province_en: { type: String, default: '', trim: true },
    district_code: { type: String, required: true, trim: true, index: true },
    district_kh: { type: String, default: '', trim: true },
    district_en: { type: String, default: '', trim: true },
    commune_code: { type: String, required: true, trim: true, index: true },
    commune_kh: { type: String, default: '', trim: true },
    commune_en: { type: String, default: '', trim: true },
    village_code: { type: String, required: true, unique: true, trim: true, index: true },
    village_kh: { type: String, default: '', trim: true },
    village_en: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

export const CambodiaAddress = mongoose.model('CambodiaAddress', cambodiaAddressSchema);
