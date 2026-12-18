import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as availabilityService from './availability.service.js';

export const getListingBlocks = asyncHandler(async (req, res) => {
  const result = await availabilityService.getListingAvailability(
    req.params.listingId,
    req.query
  );
  return sendSuccess(res, { data: result });
});

export const createBlock = asyncHandler(async (req, res) => {
  const block = await availabilityService.createManualBlock(
    req.user,
    req.params.listingId,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Dates blocked on availability calendar',
    data: { block },
  });
});

export const deleteBlock = asyncHandler(async (req, res) => {
  const result = await availabilityService.removeManualBlock(
    req.user,
    req.params.blockId
  );
  return sendSuccess(res, { message: 'Block removed', data: result });
});

