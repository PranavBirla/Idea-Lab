import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as usersService from './users.service.js';

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, { data: { user: req.user.toSelf() } });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await usersService.updateMyProfile(req.user._id, req.body);
  return sendSuccess(res, { message: 'Profile updated', data: { user } });
});

export const getSaved = asyncHandler(async (req, res) => {
  const items = await usersService.getSavedListings(req.user._id);
  return sendSuccess(res, { data: { items } });
});

export const toggleSaved = asyncHandler(async (req, res) => {
  const result = await usersService.toggleSavedListing(
    req.user._id,
    req.params.listingId
  );
  return sendSuccess(res, {
    message: result.saved ? 'Saved to favourites' : 'Removed from favourites',
    data: result,
  });
});

export const getPublicUser = asyncHandler(async (req, res) => {
  const profile = await usersService.getPublicProfile(req.params.id);
  return sendSuccess(res, { data: profile });
});

export const getUserReviews = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const result = await usersService.getUserReviews(req.params.id, { page, limit });
  return sendSuccess(res, { data: result });
});

