import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './pricing.controller.js';
import { calculateQuoteSchema, suggestPricingSchema } from './pricing.validation.js';

const router = Router();

router.post('/suggest', authenticate, validate(suggestPricingSchema), controller.suggest);
router.post('/quote', validate(calculateQuoteSchema), controller.quote);

export default router;

