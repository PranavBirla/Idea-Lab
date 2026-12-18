import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './reviews.controller.js';
import { createReviewSchema, reportReviewSchema } from './reviews.validation.js';

const router = Router();

router.use(authenticate);
router.get('/me', controller.myReviews);
router.get('/booking/:bookingId', controller.byBooking);
router.post('/', validate(createReviewSchema), controller.create);
router.post('/:id/report', validate(reportReviewSchema), controller.report);

export default router;

