import mongoose from 'mongoose';

const userReportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      default: null,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    category: {
      type: String,
      enum: ['SPAM', 'HARASSMENT', 'SUSPECTED_FRAUD', 'PROHIBITED_ITEM', 'NO_SHOW', 'OTHER'],
      default: 'OTHER',
    },
    status: {
      type: String,
      enum: ['OPEN', 'UNDER_REVIEW', 'ACTION_TAKEN', 'DISMISSED'],
      default: 'OPEN',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolutionNote: {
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

export const UserReport = mongoose.model('UserReport', userReportSchema);

