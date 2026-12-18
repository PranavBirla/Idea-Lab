import { z } from 'zod';
import { ITEM_CONDITIONS, LISTING_STATUSES } from '../../config/constants.js';

const pricingSchema = z.object({
  isFree: z.boolean().default(false),
  hourly: z.number().min(0).nullable().optional(),
  daily: z.number().min(0).nullable().optional(),
  weekly: z.number().min(0).nullable().optional(),
  monthly: z.number().min(0).nullable().optional(),
});

const imageSchema = z.object({
  url: z.string().min(1),
  publicId: z.string().optional().default(''),
  caption: z.string().max(160).optional().default(''),
});

export const createListingSchema = z.object({
  title: z.string().min(4).max(120),
  description: z.string().min(15).max(3000),
  category: z.string().min(1, 'Category is required'),
  subcategory: z.string().max(80).optional().default(''),
  images: z.array(imageSchema).max(6).default([]),
  condition: z.enum(ITEM_CONDITIONS).default('GOOD'),
  brand: z.string().max(80).optional().default(''),
  modelName: z.string().max(80).optional().default(''),
  estimatedReplacementValue: z.number().min(100, 'Estimated replacement value must be at least ₹100'),
  pricing: pricingSchema,
  securityDeposit: z.number().min(0).default(0),
  minDurationHours: z.number().min(1).default(4),
  maxDurationDays: z.number().min(1).default(30),
  pickupLocation: z.object({
    city: z.string().min(2).max(60).default('Bhopal'),
    area: z.string().min(2, 'Neighborhood / area is required').max(120),
    exactAddress: z.string().max(300).optional().default(''),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  }),
  accessoriesIncluded: z.array(z.string().max(80)).max(20).optional().default([]),
  usageGuidelines: z.string().max(1000).optional().default(''),
  status: z
    .enum([LISTING_STATUSES.DRAFT, LISTING_STATUSES.PUBLISHED])
    .optional()
    .default(LISTING_STATUSES.PUBLISHED),
});

export const updateListingSchema = createListingSchema.partial();

export const updateListingStatusSchema = z.object({
  status: z.enum([
    LISTING_STATUSES.DRAFT,
    LISTING_STATUSES.PUBLISHED,
    LISTING_STATUSES.PAUSED,
    LISTING_STATUSES.UNAVAILABLE,
    LISTING_STATUSES.ARCHIVED,
  ]),
});

