import mongoose from 'mongoose';
import {
  AGREEMENT_VERSION,
  BOOKING_STATUSES,
  CURRENCY,
  DEPOSIT_STATUSES,
  ITEM_CONDITIONS,
} from '../config/constants.js';

const evidenceSchema = new mongoose.Schema(
  {
    condition: { type: String, enum: ITEM_CONDITIONS },
    photographs: [{ url: String, publicId: String, caption: String }],
    accessoriesConfirmed: [{ type: String }],
    existingDamageNotes: { type: String, default: '' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    recordedAt: { type: Date, default: Date.now },
    borrowerAcknowledgedAt: { type: Date, default: null },
    lenderAcknowledgedAt: { type: Date, default: null },
  },
  { _id: false }
);

const extensionRequestSchema = new mongoose.Schema(
  {
    requestedNewEnd: { type: Date, required: true },
    additionalHours: { type: Number, required: true },
    additionalCharge: { type: Number, required: true },
    reason: { type: String, default: '' },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    requestedAt: { type: Date, default: Date.now },
    respondedAt: { type: Date, default: null },
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: true }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    lender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    borrower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestedStart: { type: Date, required: true },
    requestedEnd: { type: Date, required: true },
    expiresAt: { type: Date, default: null },
    approvedAt: { type: Date, default: null },
    confirmedAt: { type: Date, default: null },
    pickupConfirmedAt: { type: Date, default: null },
    actualPickupAt: { type: Date, default: null },
    returnDeadline: { type: Date, required: true },
    returnInitiatedAt: { type: Date, default: null },
    actualReturnAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    cancellationReason: { type: String, default: '' },

    borrowerNote: { type: String, maxlength: 1000, default: '' },
    lenderNote: { type: String, maxlength: 1000, default: '' },

    // Immutable snapshot saved at request/confirmation time
    pricingSnapshot: {
      currency: { type: String, default: CURRENCY },
      listingTitle: { type: String, required: true },
      estimatedReplacementValue: { type: Number, required: true },
      pricingTierUsed: {
        type: String,
        enum: ['FREE', 'HOURLY', 'DAILY', 'WEEKLY', 'MONTHLY'],
        required: true,
      },
      unitRate: { type: Number, required: true },
      durationHours: { type: Number, required: true },
      billableUnits: { type: Number, required: true },
      rentalCharge: { type: Number, required: true },
      depositAmount: { type: Number, required: true },
      platformFee: { type: Number, default: 0 },
      discountAmount: { type: Number, default: 0 },
      totalIndicativeAmount: { type: Number, required: true },
      lateFeePerHour: { type: Number, default: 0 },
      cancellationPolicy: { type: String, default: 'Free cancellation before confirmed pickup.' },
    },

    amounts: {
      rentalCharge: { type: Number, required: true },
      depositAmount: { type: Number, required: true },
      extensionCharges: { type: Number, default: 0 },
      lateFeeEvaluated: { type: Number, default: 0 },
      totalFinalAmount: { type: Number, required: true },
    },

    depositStatus: {
      type: String,
      enum: Object.values(DEPOSIT_STATUSES),
      default: DEPOSIT_STATUSES.EXPECTED,
    },
    depositNotes: { type: String, default: '' },

    agreement: {
      version: { type: String, default: AGREEMENT_VERSION },
      hash: { type: String, default: '' },
      termsSummary: { type: String, default: '' },
      borrowerAcceptedAt: { type: Date, default: null },
      lenderAcceptedAt: { type: Date, default: null },
    },

    pickupEvidence: { type: evidenceSchema, default: null },
    returnEvidence: { type: evidenceSchema, default: null },
    pickupConfirmedByBorrowerAt: { type: Date, default: null },
    pickupConfirmedByLenderAt: { type: Date, default: null },
    returnConfirmedByBorrowerAt: { type: Date, default: null },
    returnConfirmedByLenderAt: { type: Date, default: null },

    extensionRequests: [extensionRequestSchema],

    overdueStatus: {
      isOverdue: { type: Boolean, default: false },
      markedOverdueAt: { type: Date, default: null },
      overdueHours: { type: Number, default: 0 },
    },

    status: {
      type: String,
      enum: Object.values(BOOKING_STATUSES),
      default: BOOKING_STATUSES.REQUESTED,
      index: true,
    },

    statusHistory: [
      {
        status: { type: String, enum: Object.values(BOOKING_STATUSES), required: true },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        reason: { type: String, default: '' },
        changedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

bookingSchema.index({ listing: 1, status: 1, requestedStart: 1, requestedEnd: 1 });
bookingSchema.index({ borrower: 1, status: 1, createdAt: -1 });
bookingSchema.index({ lender: 1, status: 1, createdAt: -1 });
bookingSchema.index({ status: 1, returnDeadline: 1 });
bookingSchema.index({ status: 1, expiresAt: 1 });

export const Booking = mongoose.model('Booking', bookingSchema);

