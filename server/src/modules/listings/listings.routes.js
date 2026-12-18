import { Router } from 'express';
import {
  authenticate,
  optionalAuth,
  requireVerifiedEmail,
} from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './listings.controller.js';
import {
  createListingSchema,
  updateListingSchema,
  updateListingStatusSchema,
} from './listings.validation.js';

const router = Router();

router.get('/', controller.list);
router.get('/my-listings', authenticate, controller.myListings);
router.get('/:id', optionalAuth, controller.getOne);

router.post(
  '/',
  authenticate,
  requireVerifiedEmail,
  validate(createListingSchema),
  controller.create
);
router.patch(
  '/:id',
  authenticate,
  requireVerifiedEmail,
  validate(updateListingSchema),
  controller.update
);
router.patch(
  '/:id/status',
  authenticate,
  validate(updateListingStatusSchema),
  controller.updateStatus
);
router.delete('/:id', authenticate, controller.remove);

export default router;

