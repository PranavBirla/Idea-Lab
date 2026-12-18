import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as reviewsService from './reviews.service.js';

export const create = asyncHandler(async (req, res) => {
  const review = await reviewsService.createReview(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Review submitted',
    data: { review },
  });
});

export const myReviews = asyncHandler(async (req, res) => {
  const data = await reviewsService.getMyReviews(req.user._id);
  return sendSuccess(res, { data });
});

export const byBooking = asyncHandler(async (req, res) => {
  const reviews = await reviewsService.getBookingReviews(req.user, req.params.bookingId);
  return sendSuccess(res, { data: { reviews } });
});

export const report = asyncHandler(async (req, res) => {
  const review = await reviewsService.reportReview(
    req.user,
    req.params.id,
    req.body.reason
  );
  return sendSuccess(res, {
    message: 'Review reported for moderation',
    data: { review },
  });
});

