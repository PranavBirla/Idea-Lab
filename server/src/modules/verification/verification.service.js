import { env } from '../../config/env.js';
import { VERIFICATION_STATUSES, VERIFICATION_TYPES } from '../../config/constants.js';
import { User } from '../../models/User.js';
import { VerificationRecord } from '../../models/VerificationRecord.js';
import { PlatformSetting } from '../../models/PlatformSetting.js';
import { AppError, notFoundError } from '../../utils/AppError.js';
import { generateOtp, hashToken } from '../../utils/crypto.js';
import { addHoursUtc } from '../../utils/date.js';
import { getIdentityProvider } from './identityProvider.js';
import { createNotification } from '../notifications/notifications.service.js';

const AADHAAR_PATTERN = /\b\d{4}\s?\d{4}\s?\d{4}\b/;

export async function requestPhoneOtp(userId, phone) {
  const user = await User.findById(userId);
  if (!user) throw notFoundError('User not found');

  const otp = generateOtp(6);
  user.phone = phone;
  user.phoneOtpHash = hashToken(otp);
  user.phoneOtpExpiresAt = addHoursUtc(new Date(), 0.25); // 15 minutes
  user.verification.phoneVerified = false;
  await user.save();

  // SMS provider hook would go here once approved & consented
  if (!env.isProd && !env.isTest) {
    console.info(`[DEV PHONE OTP] ${phone} -> ${otp}`);
  }

  return {
    sent: true,
    phone,
    ...(!env.isProd ? { devOtp: otp } : {}),
  };
}

export async function verifyPhoneOtp(userId, otp) {
  const user = await User.findById(userId).select('+phoneOtpHash +phoneOtpExpiresAt');
  if (!user) throw notFoundError('User not found');

  if (
    !user.phoneOtpHash ||
    !user.phoneOtpExpiresAt ||
    user.phoneOtpExpiresAt <= new Date() ||
    hashToken(otp) !== user.phoneOtpHash
  ) {
    throw new AppError('Invalid or expired OTP', 400, 'INVALID_OTP');
  }

  user.verification.phoneVerified = true;
  user.verification.phoneVerifiedAt = new Date();
  user.phoneOtpHash = null;
  user.phoneOtpExpiresAt = null;
  await user.save();

  await VerificationRecord.create({
    user: user._id,
    type: VERIFICATION_TYPES.PHONE_OTP,
    provider: 'OTP_VERIFICATION',
    status: VERIFICATION_STATUSES.APPROVED,
    reference: `phone_${user.phone.slice(-4)}`,
    reviewedAt: new Date(),
  });

  return user.toSelf();
}

export async function submitVerificationRequest(userId, payload) {
  const user = await User.findById(userId);
  if (!user) throw notFoundError('User not found');

  if (AADHAAR_PATTERN.test(payload.notes || '')) {
    throw new AppError(
      'Do not enter raw Aadhaar numbers or government ID digits in notes.',
      400,
      'SENSITIVE_DATA_REJECTED'
    );
  }

  if (payload.type === VERIFICATION_TYPES.IDENTITY) {
    // Only allow submission for approved provider review — never auto-approve government ID
    const provider = getIdentityProvider('MANUAL_ADMIN');
    const initResult = await provider.initiateVerification({
      user,
      type: payload.type,
    });

    const record = await VerificationRecord.create({
      user: user._id,
      type: payload.type,
      provider: initResult.provider,
      status: VERIFICATION_STATUSES.PENDING,
      reference: initResult.reference,
      documentUrls: payload.documentUrls,
      metadata: {
        institutionName: payload.institutionName,
        city: payload.city,
        notes: payload.notes,
      },
    });

    user.verification.identityStatus = VERIFICATION_STATUSES.PENDING;
    await user.save();

    return record;
  }

  const record = await VerificationRecord.create({
    user: user._id,
    type: payload.type,
    provider: 'MANUAL_ADMIN',
    status: VERIFICATION_STATUSES.PENDING,
    reference: `${payload.type}-${Date.now()}`,
    documentUrls: payload.documentUrls,
    metadata: {
      institutionName: payload.institutionName,
      city: payload.city,
      notes: payload.notes,
    },
  });

  if (payload.type === VERIFICATION_TYPES.COLLEGE_ID) {
    user.verification.collegeIdStatus = VERIFICATION_STATUSES.PENDING;
  } else if (payload.type === VERIFICATION_TYPES.ADDRESS) {
    user.verification.addressStatus = VERIFICATION_STATUSES.PENDING;
  } else if (payload.type === VERIFICATION_TYPES.HIGH_VALUE) {
    user.verification.highValueStatus = VERIFICATION_STATUSES.PENDING;
  }
  await user.save();

  await createNotification({
    userId: user._id,
    type: 'VERIFICATION_SUBMITTED',
    title: 'Verification request received',
    message: `Your ${payload.type.replace('_', ' ')} verification request is pending review.`,
    relatedEntity: { kind: 'VERIFICATION', id: record._id },
    actionUrl: '/dashboard/verification',
  });

  return record;
}

export async function getMyVerificationStatus(userId) {
  const [user, records, settings] = await Promise.all([
    User.findById(userId),
    VerificationRecord.find({ user: userId }).sort({ createdAt: -1 }),
    PlatformSetting.findOne({ key: 'global' }),
  ]);

  if (!user) throw notFoundError('User not found');

  return {
    verification: user.verification,
    records,
    thresholds: {
      requireIdentityAboveInr: settings?.requireIdentityAboveInr ?? 10000,
      highValueThresholdInr: settings?.highValueThresholdInr ?? 15000,
    },
  };
}

export async function checkBookingVerificationEligibility(user, listing) {
  const settings = await PlatformSetting.findOne({ key: 'global' });
  const highValueThreshold = settings?.highValueThresholdInr ?? 15000;
  const identityThreshold = settings?.requireIdentityAboveInr ?? 10000;

  if (!user.verification?.emailVerified) {
    throw new AppError(
      'Please verify your email address before requesting a rental.',
      403,
      'EMAIL_NOT_VERIFIED'
    );
  }

  const replacementValue = listing.estimatedReplacementValue || 0;

  if (
    replacementValue >= highValueThreshold &&
    user.verification?.highValueStatus !== VERIFICATION_STATUSES.APPROVED &&
    user.verification?.identityStatus !== VERIFICATION_STATUSES.APPROVED
  ) {
    throw new AppError(
      `This high-value item (estimated value ₹${replacementValue.toLocaleString('en-IN')}) requires approved Identity or High-Value verification before booking.`,
      403,
      'HIGH_VALUE_VERIFICATION_REQUIRED'
    );
  }

  if (
    replacementValue >= identityThreshold &&
    !user.verification?.phoneVerified &&
    user.verification?.collegeIdStatus !== VERIFICATION_STATUSES.APPROVED &&
    user.verification?.identityStatus !== VERIFICATION_STATUSES.APPROVED
  ) {
    throw new AppError(
      `Items valued at ₹${identityThreshold.toLocaleString('en-IN')} or above require phone, college ID, or identity verification.`,
      403,
      'ADDITIONAL_VERIFICATION_REQUIRED'
    );
  }
}

