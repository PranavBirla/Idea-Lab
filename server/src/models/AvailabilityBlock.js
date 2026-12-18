import mongoose from 'mongoose';
import { AVAILABILITY_BLOCK_TYPES } from '../config/constants.js';

const availabilityBlockSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    start: {
      type: Date,
      required: true,
    },
    end: {
      type: Date,
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(AVAILABILITY_BLOCK_TYPES),
      required: true,
    },
    source: {
      type: String,
      enum: ['SYSTEM_BOOKING', 'LENDER_MANUAL'],
      default: 'SYSTEM_BOOKING',
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

availabilityBlockSchema.index({ listing: 1, start: 1, end: 1 });

export const AvailabilityBlock = mongoose.model(
  'AvailabilityBlock',
  availabilityBlockSchema
);

