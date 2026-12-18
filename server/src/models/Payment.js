import mongoose from 'mongoose';
import { CURRENCY } from '../config/constants.js';

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    payer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    payee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: CURRENCY,
    },
    provider: {
      type: String,
      required: true,
      trim: true,
    },
    reference: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['RENTAL', 'DEPOSIT', 'REFUND', 'EXTENSION'],
      required: true,
    },
    status: {
      type: String,
      enum: ['CONFIRMED', 'REFUNDED'],
      required: true,
    },
    confirmedAt: {
      type: Date,
      required: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

export const Payment = mongoose.model('Payment', paymentSchema);

