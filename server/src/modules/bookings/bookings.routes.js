import { Router } from 'express';
import {
  authenticate,
  requireVerifiedEmail,
} from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './bookings.controller.js';
import {
  cancelBookingSchema,
  createBookingSchema,
  extensionRequestSchema,
  handoverSchema,
  rejectBookingSchema,
  respondExtensionSchema,
  updateDepositSchema,
} from './bookings.validation.js';

const router = Router();

router.use(authenticate);

router.post('/', requireVerifiedEmail, validate(createBookingSchema), controller.create);
router.get('/my-bookings', controller.myBookings);
router.get('/incoming', controller.incoming);
router.get('/:id', controller.getOne);
router.get('/:id/agreement', controller.downloadAgreement);

router.patch('/:id/approve', controller.approve);
router.patch('/:id/reject', validate(rejectBookingSchema), controller.reject);
router.patch('/:id/cancel', validate(cancelBookingSchema), controller.cancel);
router.patch('/:id/pickup', validate(handoverSchema), controller.pickup);
router.patch('/:id/return', validate(handoverSchema), controller.returnItem);
router.patch('/:id/complete', controller.complete);
router.patch('/:id/deposit', validate(updateDepositSchema), controller.updateDeposit);
router.patch('/:id/agreement/accept', controller.acceptAgreement);

router.post('/:id/extension', validate(extensionRequestSchema), controller.requestExtension);
router.patch(
  '/:id/extension/:extId',
  validate(respondExtensionSchema),
  controller.respondExtension
);

export default router;

