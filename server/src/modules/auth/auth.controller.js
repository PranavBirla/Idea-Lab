import { env } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as authService from './auth.service.js';

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  res.cookie('saajha_token', result.token, getCookieOptions());
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created. Please check your email to verify your account.',
    data: {
      user: result.user,
      ...(result.devVerificationToken
        ? { devVerificationToken: result.devVerificationToken }
        : {}),
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  res.cookie('saajha_token', result.token, getCookieOptions());
  return sendSuccess(res, {
    message: 'Logged in successfully',
    data: { user: result.user },
  });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user?._id) {
    await authService.logoutUser(req.user._id);
  }
  res.clearCookie('saajha_token', {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
  });
  return sendSuccess(res, { message: 'Logged out successfully' });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await authService.verifyEmailToken(req.body.token);
  return sendSuccess(res, {
    message: 'Email verified successfully',
    data: { user },
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  const result = await authService.resendVerificationEmail(req.body.email);
  return sendSuccess(res, {
    message: result.alreadyVerified
      ? 'Email is already verified.'
      : 'If an account exists for that email, a verification link has been sent.',
    data: result,
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body.email);
  return sendSuccess(res, {
    message: 'If an account exists for that email, a password reset link has been sent.',
    data: result,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPasswordWithToken(req.body.token, req.body.password);
  return sendSuccess(res, {
    message: 'Password reset successful. Please log in with your new password.',
  });
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    data: { user: req.user.toSelf() },
  });
});

