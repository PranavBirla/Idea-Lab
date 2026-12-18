import { z } from 'zod';
import { DISPUTE_CATEGORIES } from '../../config/constants.js';

export const createDisputeSchema = z.object({
  bookingId: z.string().min(1),
  category: z.enum(DISPUTE_CATEGORIES),
  description: z.string().min(15).max(3000),
  evidence: z
    .array(
      z.object({
        url: z.string().min(1),
        publicId: z.string().optional().default(''),
        note: z.string().max(250).optional().default(''),
      })
    )
    .max(6)
    .optional()
    .default([]),
});

export const addDisputeStatementSchema = z.object({
  statement: z.string().min(5).max(2500),
  evidence: z
    .array(
      z.object({
        url: z.string().min(1),
        publicId: z.string().optional().default(''),
        note: z.string().max(250).optional().default(''),
      })
    )
    .max(6)
    .optional()
    .default([]),
});

export const createUserReportSchema = z.object({
  reportedUserId: z.string().min(1),
  listingId: z.string().optional().nullable(),
  bookingId: z.string().optional().nullable(),
  category: z
    .enum(['SPAM', 'HARASSMENT', 'SUSPECTED_FRAUD', 'PROHIBITED_ITEM', 'NO_SHOW', 'OTHER'])
    .default('OTHER'),
  reason: z.string().min(10).max(1500),
});

