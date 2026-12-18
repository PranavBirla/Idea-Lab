import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as listingsService from './listings.service.js';

export const create = asyncHandler(async (req, res) => {
  const listing = await listingsService.createListing(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message:
      listing.status === 'UNDER_REVIEW'
        ? 'Listing submitted and flagged for quick review.'
        : 'Listing published successfully.',
    data: { listing },
  });
});

export const list = asyncHandler(async (req, res) => {
  const result = await listingsService.discoverListings(req.query);
  return sendSuccess(res, { data: result });
});

export const myListings = asyncHandler(async (req, res) => {
  const items = await listingsService.getMyListings(req.user._id);
  return sendSuccess(res, { data: { items } });
});

export const getOne = asyncHandler(async (req, res) => {
  const listing = await listingsService.getListingById(req.params.id, req.user || null);
  return sendSuccess(res, { data: { listing } });
});

export const update = asyncHandler(async (req, res) => {
  const listing = await listingsService.updateListing(req.user, req.params.id, req.body);
  return sendSuccess(res, { message: 'Listing updated', data: { listing } });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const listing = await listingsService.updateListingStatus(
    req.user,
    req.params.id,
    req.body.status
  );
  return sendSuccess(res, { message: 'Listing status updated', data: { listing } });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await listingsService.deleteListing(req.user, req.params.id);
  return sendSuccess(res, { message: 'Listing archived', data: result });
});

