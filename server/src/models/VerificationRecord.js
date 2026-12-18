import mongoose from 'mongoose';
import { VERIFICATION_STATUSES, VERIFICATION_TYPES } from '../config/constants.js';

const verificationRecordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(VERIFICATION_TYPES),
      required: true,
    },
    provider: {
      type: String,
      default: 'MANUAL_ADMIN',
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(VERIFICATION_STATUSES),
      default: VERIFICATION_STATUSES.PENDING,
    },
    reference: {
      type: String,
      default: '',
      trim: true,
    },
    documentUrls: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
        label: { type: String, default: 'document' },
      },
    ],
    metadata: {
      institutionName: { type: String, default: '' },
      city: { type: String, default: '' },
      notes: { type: String, default: '' },
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewNote: {
      type: String,
      default: '',
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

verificationRecordSchema.index({ user: 1, type: 1, createdAt: -1 });
verificationRecordSchema.index({ status: 1, createdAt: -1 });

export const VerificationRecord = mongoose.model(
  'VerificationRecord',
  verificationRecordSchema
);

