import { z } from 'zod';
import { VERIFICATION_TYPES } from '../../config/constants.js';

export const requestPhoneOtpSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
});

export const verifyPhoneOtpSchema = z.object({
  otp: z.string().length(6, 'OTP must be 6 digits'),
});

export const submitVerificationSchema = z.object({
  type: z.enum([
    VERIFICATION_TYPES.COLLEGE_ID,
    VERIFICATION_TYPES.ADDRESS,
    VERIFICATION_TYPES.IDENTITY,
    VERIFICATION_TYPES.HIGH_VALUE,
  ]),
  documentUrls: z
    .array(
      z.object({
        url: z.string().min(1),
        publicId: z.string().optional().default(''),
        label: z.string().optional().default('document'),
      })
    )
    .min(1, 'At least one supporting document is required')
    .max(4),
  institutionName: z.string().max(120).optional().default(''),
  city: z.string().max(60).optional().default('Bhopal'),
  notes: z.string().max(500).optional().default(''),
});

