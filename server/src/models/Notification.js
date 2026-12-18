import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    relatedEntity: {
      kind: {
        type: String,
        enum: ['BOOKING', 'LISTING', 'VERIFICATION', 'DISPUTE', 'SUPPORT', 'MESSAGE', 'USER'],
        default: 'BOOKING',
      },
      id: {
        type: mongoose.Schema.Types.ObjectId,
        default: null,
      },
    },
    actionUrl: {
      type: String,
      default: '',
    },
    dedupKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    channels: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
    },
    emailDelivery: {
      status: {
        type: String,
        enum: ['NOT_APPLICABLE', 'PENDING', 'SENT', 'FAILED'],
        default: 'NOT_APPLICABLE',
      },
      providerId: { type: String, default: '' },
      error: { type: String, default: '' },
      attempts: { type: Number, default: 0 },
      lastAttemptAt: { type: Date, default: null },
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);

