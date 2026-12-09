import mongoose from 'mongoose';

const websiteRevisionSchema = new mongoose.Schema(
  {
    entityType: { type: String, enum: ['page', 'content'], required: true, index: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    version: { type: Number, required: true },
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

websiteRevisionSchema.index({ entityType: 1, entityId: 1, version: -1 });

export const WebsiteRevision = mongoose.model('WebsiteRevision', websiteRevisionSchema);
