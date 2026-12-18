import mongoose from 'mongoose';

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    highValueThresholdInr: {
      type: Number,
      default: 15000,
    },
    requireIdentityAboveInr: {
      type: Number,
      default: 10000,
    },
    pendingRequestExpiryHours: {
      type: Number,
      default: 48,
    },
    platformFeePercent: {
      type: Number,
      default: 0, // 0 in MVP
    },
    maxActiveListingsPerUser: {
      type: Number,
      default: 50,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    announcementBanner: {
      type: String,
      default: '',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export const PlatformSetting = mongoose.model('PlatformSetting', platformSettingSchema);

