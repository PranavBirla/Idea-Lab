import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './availability.controller.js';
import { createBlockSchema } from './availability.validation.js';

const router = Router();

router.get('/listing/:listingId', controller.getListingBlocks);
router.post(
  '/listing/:listingId/block',
  authenticate,
  validate(createBlockSchema),
  controller.createBlock
);
router.delete('/block/:blockId', authenticate, controller.deleteBlock);

export default router;

