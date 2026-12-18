import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './verification.controller.js';
import {
  requestPhoneOtpSchema,
  submitVerificationSchema,
  verifyPhoneOtpSchema,
} from './verification.validation.js';

const router = Router();

router.use(authenticate);
router.get('/me', controller.getStatus);
router.post('/phone/request-otp', validate(requestPhoneOtpSchema), controller.requestOtp);
router.post('/phone/verify-otp', validate(verifyPhoneOtpSchema), controller.verifyOtp);
router.post('/submit', validate(submitVerificationSchema), controller.submit);

export default router;

