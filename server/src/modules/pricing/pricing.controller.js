import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as pricingService from './pricing.service.js';

export const suggest = asyncHandler(async (req, res) => {
  const data = await pricingService.getSuggestedPricing(req.body);
  return sendSuccess(res, { data });
});

export const quote = asyncHandler(async (req, res) => {
  const data = await pricingService.getQuoteForRequest(req.body);
  return sendSuccess(res, { data: { quote: data } });
});

