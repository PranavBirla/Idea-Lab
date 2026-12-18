import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { ACCOUNT_STATUSES, ROLES, VERIFICATION_STATUSES, VERIFICATION_TYPES } from '../../config/constants.js';
import { User } from '../../models/User.js';
import { VerificationRecord } from '../../models/VerificationRecord.js';
import { sendEmail } from '../../services/email.service.js';
import { AppError, forbiddenError, unauthorizedError } from '../../utils/AppError.js';
import { generateRandomToken, hashToken } from '../../utils/crypto.js';
import { addHoursUtc } from '../../utils/date.js';

function signSessionToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      tv: user.tokenVersion ?? 0,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function generateUniqueUsername(fullName, email) {
  const baseSource = fullName || email.split('@')[0] || 'member';
  const base =
    baseSource
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 20) || 'member';

  let candidate = base;
  let attempt = 0;
  while (await User.exists({ username: candidate })) {
    attempt += 1;
    candidate = `${base}${Math.floor(100 + Math.random() * 900)}`;
    if (attempt > 10) {
      candidate = `${base}${Date.now().toString().slice(-5)}`;
      break;
    }
  }
  return candidate;
}

export async function registerUser({ fullName, email, password, phone, city, area }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_IN_USE');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const username = await generateUniqueUsername(fullName, normalizedEmail);

  const rawVerifyToken = generateRandomToken(32);
  const tokenHash = hashToken(rawVerifyToken);
  const expiresAt = addHoursUtc(new Date(), 24);

  const user = await User.create({
    fullName: fullName.trim(),
    username,
    email: normalizedEmail,
    passwordHash,
    phone: phone || '',
    profile: {
      city: city || 'Bhopal',
      area: area || '',
    },
    role: ROLES.USER, // Always enforce USER on self-registration
    accountStatus: ACCOUNT_STATUSES.ACTIVE,
    termsAcceptedAt: new Date(),
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: expiresAt,
  });

  const verifyUrl = `${env.frontendUrl}/verify-email?token=${rawVerifyToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your Saajha account',
    html: `<div style="font-family:sans-serif;color:#1F2421;line-height:1.6;">
      <h2>Welcome to Saajha, ${user.fullName}</h2>
      <p>Please verify your email address to start borrowing and lending items in ${user.profile.city}.</p>
      <p><a href="${verifyUrl}" style="display:inline-block;padding:10px 18px;background:#2F6F5E;color:#fff;text-decoration:none;border-radius:6px;">Verify Email Address</a></p>
      <p>Or copy this link: ${verifyUrl}</p>
      <p>This link expires in 24 hours and can only be used once.</p>
    </div>`,
    text: `Welcome to Saajha, ${user.fullName}. Verify your email: ${verifyUrl}`,
  });

  const token = signSessionToken(user);

  return {
    user: user.toSelf(),
    token,
    // Safe dev convenience only in non-production when Resend is unconfigured
    ...(!env.isProd && !env.resendApiKey ? { devVerificationToken: rawVerifyToken } : {}),
  };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+passwordHash +tokenVersion'
  );
  if (!user) {
    throw unauthorizedError('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw unauthorizedError('Invalid email or password');
  }

  if (user.accountStatus === ACCOUNT_STATUSES.SUSPENDED) {
    throw forbiddenError('Your account has been suspended. Please contact support.');
  }
  if (user.accountStatus === ACCOUNT_STATUSES.DEACTIVATED) {
    throw forbiddenError('Your account is deactivated.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signSessionToken(user);
  return { user: user.toSelf(), token };
}

export async function logoutUser(userId) {
  if (!userId) return;
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
}

export async function verifyEmailToken(rawToken) {
  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw new AppError(
      'Verification link is invalid or has expired.',
      400,
      'INVALID_VERIFICATION_TOKEN'
    );
  }

  user.verification.emailVerified = true;
  user.verification.emailVerifiedAt = new Date();
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpiresAt = null;
  await user.save();

  await VerificationRecord.create({
    user: user._id,
    type: VERIFICATION_TYPES.EMAIL,
    provider: 'RESEND_TOKEN',
    status: VERIFICATION_STATUSES.APPROVED,
    reference: 'email_link',
    reviewedAt: new Date(),
  });

  return user.toSelf();
}

export async function resendVerificationEmail(email) {
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    // Avoid user enumeration
    return { sent: true };
  }
  if (user.verification?.emailVerified) {
    return { alreadyVerified: true };
  }

  const rawToken = generateRandomToken(32);
  user.emailVerificationTokenHash = hashToken(rawToken);
  user.emailVerificationExpiresAt = addHoursUtc(new Date(), 24);
  await user.save();

  const verifyUrl = `${env.frontendUrl}/verify-email?token=${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your Saajha email address',
    html: `<p>Click <a href="${verifyUrl}">here</a> to verify your email address. Valid for 24 hours.</p>`,
    text: `Verify your Saajha email: ${verifyUrl}`,
  });

  return {
    sent: true,
    ...(!env.isProd && !env.resendApiKey ? { devVerificationToken: rawToken } : {}),
  };
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    return { sent: true };
  }

  const rawToken = generateRandomToken(32);
  user.passwordResetTokenHash = hashToken(rawToken);
  user.passwordResetExpiresAt = addHoursUtc(new Date(), 1);
  await user.save();

  const resetUrl = `${env.frontendUrl}/reset-password?token=${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your Saajha password',
    html: `<p>Hi ${user.fullName},</p><p>Reset your password using <a href="${resetUrl}">this link</a>. It expires in 1 hour.</p>`,
    text: `Reset your Saajha password: ${resetUrl}`,
  });

  return {
    sent: true,
    ...(!env.isProd && !env.resendApiKey ? { devResetToken: rawToken } : {}),
  };
}

export async function resetPasswordWithToken(rawToken, newPassword) {
  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt +tokenVersion');

  if (!user) {
    throw new AppError(
      'Password reset link is invalid or has expired.',
      400,
      'INVALID_RESET_TOKEN'
    );
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.tokenVersion = (user.tokenVersion || 0) + 1; // Invalidate existing sessions
  await user.save();

  return { reset: true };
}

