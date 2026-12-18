import { z } from 'zod';
import { ITEM_CONDITIONS } from '../../config/constants.js';

export const suggestPricingSchema = z.object({
  categoryId: z.string().min(1),
  condition: z.enum(ITEM_CONDITIONS).default('GOOD'),
  estimatedReplacementValue: z.number().min(100),
});

export const calculateQuoteSchema = z.object({
  listingId: z.string().min(1),
  start: z.string().min(1),
  end: z.string().min(1),
});

