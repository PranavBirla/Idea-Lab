import { z } from 'zod';
import {
  ACCOUNT_STATUSES,
  DISPUTE_STATUSES,
  LISTING_STATUSES,
  ROLES,
  SUPPORT_STATUSES,
  VERIFICATION_STATUSES,
} from '../../config/constants.js';

export const updateUserStatusSchema = z.object({
  accountStatus: z.enum(Object.values(ACCOUNT_STATUSES)),
  reason: z.string().max(400).optional().default(''),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(Object.values(ROLES)),
});

export const moderateListingSchema = z.object({
  status: z.enum([
    LISTING_STATUSES.PUBLISHED,
    LISTING_STATUSES.REJECTED,
    LISTING_STATUSES.UNDER_REVIEW,
    LISTING_STATUSES.ARCHIVED,
  ]),
  reason: z.string().max(400).optional().default(''),
});

export const reviewVerificationSchema = z.object({
  status: z.enum([
    VERIFICATION_STATUSES.APPROVED,
    VERIFICATION_STATUSES.REJECTED,
    VERIFICATION_STATUSES.RESUBMISSION_REQUIRED,
  ]),
  reviewNote: z.string().max(500).optional().default(''),
});

export const resolveDisputeSchema = z.object({
  status: z.enum(Object.values(DISPUTE_STATUSES)),
  summary: z.string().max(1500).optional().default(''),
  depositGuidance: z.string().max(500).optional().default(''),
});

export const updateTicketAdminSchema = z.object({
  status: z.enum(Object.values(SUPPORT_STATUSES)).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  assignedToMe: z.boolean().optional(),
});

export const upsertCategorySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(80).optional(),
  description: z.string().max(300).optional().default(''),
  icon: z.string().max(40).optional().default('Package'),
  subcategories: z.array(z.string()).optional().default([]),
  active: z.boolean().optional().default(true),
  pricingConfig: z
    .object({
      minDailyPrice: z.number().min(0).optional(),
      maxDailyPrice: z.number().min(1).optional(),
      suggestedDailyRatePercent: z.number().min(0.1).max(50).optional(),
      defaultDepositPercent: z.number().min(0).max(100).optional(),
      maxDepositAmount: z.number().min(0).optional(),
      minDurationHours: z.number().min(1).optional(),
      maxDurationDays: z.number().min(1).optional(),
      outlierMultiplier: z.number().min(0.05).max(5).optional(),
    })
    .optional(),
  restrictions: z
    .object({
      restricted: z.boolean().optional(),
      requireManualReview: z.boolean().optional(),
      prohibitedKeywords: z.array(z.string()).optional(),
      guidanceNote: z.string().optional(),
    })
    .optional(),
});

export const updateSettingsSchema = z.object({
  highValueThresholdInr: z.number().min(1000).optional(),
  requireIdentityAboveInr: z.number().min(500).optional(),
  pendingRequestExpiryHours: z.number().min(1).max(168).optional(),
  platformFeePercent: z.number().min(0).max(30).optional(),
  maxActiveListingsPerUser: z.number().min(1).max(500).optional(),
  maintenanceMode: z.boolean().optional(),
  announcementBanner: z.string().max(300).optional(),
});

export const reviewReportSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'ACTION_TAKEN', 'DISMISSED']),
  resolutionNote: z.string().max(500).optional().default(''),
});

