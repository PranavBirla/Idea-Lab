import { z } from 'zod';

export const createReviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1200).optional().default(''),
});

export const reportReviewSchema = z.object({
  reason: z.string().min(5).max(500),
});

