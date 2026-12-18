import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as verificationService from './verification.service.js';

export const getStatus = asyncHandler(async (req, res) => {
  const data = await verificationService.getMyVerificationStatus(req.user._id);
  return sendSuccess(res, { data });
});

export const requestOtp = asyncHandler(async (req, res) => {
  const data = await verificationService.requestPhoneOtp(req.user._id, req.body.phone);
  return sendSuccess(res, {
    message: 'OTP generated for phone verification',
    data,
  });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const user = await verificationService.verifyPhoneOtp(req.user._id, req.body.otp);
  return sendSuccess(res, {
    message: 'Phone number verified successfully',
    data: { user },
  });
});

export const submit = asyncHandler(async (req, res) => {
  const record = await verificationService.submitVerificationRequest(
    req.user._id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Verification submitted for review',
    data: { record },
  });
});

