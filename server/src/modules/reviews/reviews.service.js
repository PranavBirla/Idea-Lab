import { BOOKING_STATUSES } from '../../config/constants.js';
import { Booking } from '../../models/Booking.js';
import { Review } from '../../models/Review.js';
import { User } from '../../models/User.js';
import { AppError, forbiddenError, notFoundError } from '../../utils/AppError.js';

export async function recalculateUserRating(userId) {
  const stats = await Review.aggregate([
    { $match: { reviewee: userId, moderationStatus: 'VISIBLE' } },
    {
      $group: {
        _id: '$reviewee',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const avg = stats[0] ? Number(stats[0].avg.toFixed(2)) : 0;
  const count = stats[0] ? stats[0].count : 0;

  await User.updateOne(
    { _id: userId },
    { $set: { 'stats.ratingAvg': avg, 'stats.ratingCount': count } }
  );
}

export async function createReview(reviewer, { bookingId, rating, comment }) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');

  if (booking.status !== BOOKING_STATUSES.COMPLETED) {
    throw new AppError(
      'Reviews can only be submitted for completed rentals.',
      400,
      'BOOKING_NOT_COMPLETED'
    );
  }

  const uid = String(reviewer._id);
  const isLender = String(booking.lender) === uid;
  const isBorrower = String(booking.borrower) === uid;

  if (!isLender && !isBorrower) {
    throw forbiddenError('Only booking participants can submit a review.');
  }

  const revieweeId = isLender ? booking.borrower : booking.lender;
  if (String(revieweeId) === uid) {
    throw new AppError('Self-reviews are not allowed.', 400, 'SELF_REVIEW_FORBIDDEN');
  }

  const existing = await Review.findOne({ booking: booking._id, reviewer: reviewer._id });
  if (existing) {
    throw new AppError(
      'You have already reviewed this booking.',
      409,
      'REVIEW_ALREADY_EXISTS'
    );
  }

  const review = await Review.create({
    booking: booking._id,
    listing: booking.listing,
    reviewer: reviewer._id,
    reviewee: revieweeId,
    reviewerRole: isLender ? 'LENDER' : 'BORROWER',
    rating,
    comment: comment || '',
  });

  await recalculateUserRating(revieweeId);
  return review;
}

export async function getBookingReviews(user, bookingId) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  const uid = String(user._id);
  if (
    String(booking.lender) !== uid &&
    String(booking.borrower) !== uid &&
    user.role !== 'ADMIN'
  ) {
    throw forbiddenError('Access denied');
  }

  return Review.find({ booking: bookingId })
    .populate('reviewer', 'fullName username profile.avatarUrl')
    .populate('reviewee', 'fullName username profile.avatarUrl');
}

export async function getMyReviews(userId) {
  const [received, given] = await Promise.all([
    Review.find({ reviewee: userId, moderationStatus: 'VISIBLE' })
      .populate('reviewer', 'fullName username profile.avatarUrl')
      .populate('listing', 'title')
      .sort({ createdAt: -1 }),
    Review.find({ reviewer: userId })
      .populate('reviewee', 'fullName username profile.avatarUrl')
      .populate('listing', 'title')
      .sort({ createdAt: -1 }),
  ]);

  return { received, given };
}

export async function reportReview(user, reviewId, reason) {
  const review = await Review.findById(reviewId);
  if (!review) throw notFoundError('Review not found');

  review.isReported = true;
  review.reportReason = reason;
  review.reportedBy = user._id;
  review.moderationStatus = 'UNDER_REVIEW';
  await review.save();
  return review;
}

