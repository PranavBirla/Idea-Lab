import mongoose from 'mongoose';
import { DISPUTE_CATEGORIES, DISPUTE_STATUSES } from '../config/constants.js';

const disputeSchema = new mongoose.Schema(
  {
    disputeCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      enum: DISPUTE_CATEGORIES,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    evidence: [
      {
        submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
        note: { type: String, default: '' },
        submittedAt: { type: Date, default: Date.now },
      },
    ],
    explanations: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        statement: { type: String, required: true, maxlength: 2500 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: Object.values(DISPUTE_STATUSES),
      default: DISPUTE_STATUSES.OPEN,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolution: {
      summary: { type: String, default: '' },
      depositGuidance: { type: String, default: '' },
      resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      resolvedAt: { type: Date, default: null },
      // Platform decisions are internal support resolutions, never judicial determinations
      disclaimer: {
        type: String,
        default:
          'Internal platform support resolution based on submitted records; not a legal or judicial determination.',
      },
    },
  },
  { timestamps: true }
);

disputeSchema.index({ status: 1, createdAt: -1 });

export const Dispute = mongoose.model('Dispute', disputeSchema);

