import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    description: {
      type: String,
      default: '',
    },
    icon: {
      type: String,
      default: 'Package',
    },
    subcategories: [{ type: String, trim: true }],
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    pricingConfig: {
      minDailyPrice: { type: Number, default: 20, min: 0 },
      maxDailyPrice: { type: Number, default: 25000, min: 1 },
      suggestedDailyRatePercent: { type: Number, default: 2.5 }, // % of replacement value
      defaultDepositPercent: { type: Number, default: 25 },
      maxDepositAmount: { type: Number, default: 100000 },
      minDurationHours: { type: Number, default: 4 },
      maxDurationDays: { type: Number, default: 60 },
      outlierMultiplier: { type: Number, default: 0.5 }, // daily price > 50% of replacement triggers review
    },
    restrictions: {
      restricted: { type: Boolean, default: false },
      requireManualReview: { type: Boolean, default: false },
      prohibitedKeywords: [{ type: String }],
      guidanceNote: { type: String, default: '' },
    },
    active: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

categorySchema.index({ active: 1, sortOrder: 1 });

export const Category = mongoose.model('Category', categorySchema);

