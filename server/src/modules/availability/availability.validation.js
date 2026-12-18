import { z } from 'zod';

export const createBlockSchema = z.object({
  start: z.string().min(1),
  end: z.string().min(1),
  reason: z.string().max(250).optional().default('Blocked by lender'),
});

