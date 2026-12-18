import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './users.controller.js';
import { updateProfileSchema } from './users.validation.js';

const router = Router();

router.get('/me', authenticate, controller.getMe);
router.patch('/me', authenticate, validate(updateProfileSchema), controller.updateMe);
router.get('/me/saved', authenticate, controller.getSaved);
router.post('/me/saved/:listingId', authenticate, controller.toggleSaved);
router.get('/:id', controller.getPublicUser);
router.get('/:id/reviews', controller.getUserReviews);

export default router;

