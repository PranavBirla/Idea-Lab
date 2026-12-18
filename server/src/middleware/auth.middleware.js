import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ACCOUNT_STATUSES } from '../config/constants.js';
import { User } from '../models/User.js';
import { forbiddenError, unauthorizedError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function extractTokenFromRequest(req) {
  if (req.cookies?.saajha_token) {
    return req.cookies.saajha_token;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractTokenFromRequest(req);
  if (!token) {
    throw unauthorizedError('Authentication required');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    throw unauthorizedError('Invalid or expired session');
  }

  const user = await User.findById(decoded.sub).select('+tokenVersion');
  if (!user) {
    throw unauthorizedError('Account no longer exists');
  }

  if (decoded.tv !== user.tokenVersion) {
    throw unauthorizedError('Session has been invalidated. Please log in again.');
  }

  if (user.accountStatus === ACCOUNT_STATUSES.SUSPENDED) {
    throw forbiddenError('Your account is suspended. Please contact support.');
  }

  if (user.accountStatus === ACCOUNT_STATUSES.DEACTIVATED) {
    throw forbiddenError('Your account is deactivated.');
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractTokenFromRequest(req);
  if (!token) {
    return next();
  }
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub).select('+tokenVersion');
    if (
      user &&
      decoded.tv === user.tokenVersion &&
      user.accountStatus === ACCOUNT_STATUSES.ACTIVE
    ) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
});

export const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(unauthorizedError('Authentication required'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(forbiddenError('Insufficient role permissions'));
  }
  return next();
};

export const requireVerifiedEmail = (req, res, next) => {
  if (!req.user) {
    return next(unauthorizedError('Authentication required'));
  }
  if (!req.user.verification?.emailVerified) {
    return next(
      forbiddenError('Please verify your email address before performing this action.')
    );
  }
  return next();
};

