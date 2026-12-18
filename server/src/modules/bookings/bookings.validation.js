import { z } from 'zod';
import { DEPOSIT_STATUSES, ITEM_CONDITIONS } from '../../config/constants.js';

export const createBookingSchema = z.object({
  listingId: z.string().min(1),
  start: z.string().min(1),
  end: z.string().min(1),
  borrowerNote: z.string().max(1000).optional().default(''),
});

export const rejectBookingSchema = z.object({
  reason: z.string().max(500).optional().default('Declined by lender'),
});

export const cancelBookingSchema = z.object({
  reason: z.string().max(500).optional().default('Cancelled by user'),
});

const evidenceInputSchema = z.object({
  condition: z.enum(ITEM_CONDITIONS).optional().default('GOOD'),
  photographs: z
    .array(
      z.object({
        url: z.string().min(1),
        publicId: z.string().optional().default(''),
        caption: z.string().max(120).optional().default(''),
      })
    )
    .max(6)
    .optional()
    .default([]),
  accessoriesConfirmed: z.array(z.string()).optional().default([]),
  existingDamageNotes: z.string().max(1000).optional().default(''),
});

export const handoverSchema = evidenceInputSchema;

export const extensionRequestSchema = z.object({
  requestedNewEnd: z.string().min(1),
  reason: z.string().max(500).optional().default(''),
});

export const respondExtensionSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
});

export const updateDepositSchema = z.object({
  depositStatus: z.enum(Object.values(DEPOSIT_STATUSES)),
  notes: z.string().max(500).optional().default(''),
  transactionReference: z.string().max(120).optional().default(''),
  provider: z.string().max(80).optional().default('DIRECT_UPI_OR_CASH'),
});

