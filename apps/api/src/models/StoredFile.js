import mongoose from 'mongoose';

const storedFileSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, unique: true, index: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const StoredFile = mongoose.models.StoredFile || mongoose.model('StoredFile', storedFileSchema);
