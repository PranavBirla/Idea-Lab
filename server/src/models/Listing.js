import mongoose from 'mongoose';
import {
  DEFAULT_CITY,
  ITEM_CONDITIONS,
  LISTING_STATUSES,
} from '../config/constants.js';

const listingSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 4,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 15,
      maxlength: 3000,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    subcategory: {
      type: String,
      trim: true,
      default: '',
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
        caption: { type: String, default: '' },
      },
    ],
    condition: {
      type: String,
      enum: ITEM_CONDITIONS,
      required: true,
      default: 'GOOD',
    },
    brand: {
      type: String,
      trim: true,
      default: '',
    },
    modelName: {
      type: String,
      trim: true,
      default: '',
    },
    estimatedReplacementValue: {
      type: Number,
      required: true,
      min: 100,
    },
    pricing: {
      isFree: { type: Boolean, default: false },
      hourly: { type: Number, min: 0, default: null },
      daily: { type: Number, min: 0, default: null },
      weekly: { type: Number, min: 0, default: null },
      monthly: { type: Number, min: 0, default: null },
    },
    securityDeposit: {
      type: Number,
      min: 0,
      default: 0,
    },
    minDurationHours: {
      type: Number,
      min: 1,
      default: 4,
    },
    maxDurationDays: {
      type: Number,
      min: 1,
      default: 30,
    },
    pickupLocation: {
      city: { type: String, trim: true, default: DEFAULT_CITY, index: true },
      area: { type: String, trim: true, required: true },
      // Private residential address & exact coordinates are NEVER exposed publicly
      exactAddress: { type: String, trim: true, select: false, default: '' },
      exactCoordinates: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point',
        },
        coordinates: {
          type: [Number], // [lng, lat]
          default: [77.4126, 23.2599],
        },
      },
      approximateLocation: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point',
        },
        coordinates: {
          type: [Number], // [lng, lat] anonymized (~400m)
          default: [77.412, 23.26],
        },
      },
    },
    accessoriesIncluded: [{ type: String, trim: true }],
    usageGuidelines: { type: String, maxlength: 1000, default: '' },
    availability: {
      advanceNoticeHours: { type: Number, default: 2, min: 0, max: 168 },
      availableDays: {
        type: [Number], // 0=Sun..6=Sat
        default: [0, 1, 2, 3, 4, 5, 6],
      },
    },
    status: {
      type: String,
      enum: Object.values(LISTING_STATUSES),
      default: LISTING_STATUSES.PUBLISHED,
      index: true,
    },
    moderationFlag: {
      flagged: { type: Boolean, default: false },
      reason: { type: String, default: '' },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reviewedAt: { type: Date, default: null },
    },
    viewsCount: { type: Number, default: 0 },
    bookingsCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

listingSchema.index({
  title: 'text',
  description: 'text',
  brand: 'text',
  modelName: 'text',
  subcategory: 'text',
  'pickupLocation.area': 'text',
});
listingSchema.index({ 'pickupLocation.approximateLocation': '2dsphere' });
listingSchema.index({ status: 1, category: 1, 'pricing.daily': 1 });
listingSchema.index({ status: 1, createdAt: -1 });
listingSchema.index({ status: 1, bookingsCount: -1 });

export const Listing = mongoose.model('Listing', listingSchema);

