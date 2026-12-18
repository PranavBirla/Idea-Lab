import { z } from 'zod';
import { SUPPORT_CATEGORIES } from '../../config/constants.js';

export const createTicketSchema = z.object({
  bookingId: z.string().optional().nullable(),
  category: z.enum(SUPPORT_CATEGORIES).default('OTHER'),
  subject: z.string().min(4).max(200),
  description: z.string().min(10).max(3000),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional().default('MEDIUM'),
  attachments: z
    .array(
      z.object({
        url: z.string().min(1),
        publicId: z.string().optional().default(''),
      })
    )
    .max(4)
    .optional()
    .default([]),
});

export const replyTicketSchema = z.object({
  message: z.string().min(1).max(2000),
});

