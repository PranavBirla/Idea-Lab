import { AVAILABILITY_BLOCK_TYPES, BOOKING_STATUSES } from '../../config/constants.js';
import { AvailabilityBlock } from '../../models/AvailabilityBlock.js';
import { Booking } from '../../models/Booking.js';
import { Listing } from '../../models/Listing.js';
import { AppError, conflictError, forbiddenError, notFoundError } from '../../utils/AppError.js';
import { parseUtcDate } from '../../utils/date.js';

const BLOCKING_BOOKING_STATUSES = [
  BOOKING_STATUSES.APPROVED,
  BOOKING_STATUSES.CONFIRMED,
  BOOKING_STATUSES.ACTIVE,
  BOOKING_STATUSES.RETURN_PENDING,
  BOOKING_STATUSES.DISPUTED,
];

export async function findConflictingBlocks(listingId, startUtc, endUtc, excludeBookingId = null) {
  const blockFilter = {
    listing: listingId,
    start: { $lt: endUtc },
    end: { $gt: startUtc },
  };
  if (excludeBookingId) {
    blockFilter.booking = { $ne: excludeBookingId };
  }

  const bookingFilter = {
    listing: listingId,
    status: { $in: BLOCKING_BOOKING_STATUSES },
    requestedStart: { $lt: endUtc },
    returnDeadline: { $gt: startUtc },
  };
  if (excludeBookingId) {
    bookingFilter._id = { $ne: excludeBookingId };
  }

  const [blocks, bookings] = await Promise.all([
    AvailabilityBlock.find(blockFilter),
    Booking.find(bookingFilter).select('_id bookingCode requestedStart returnDeadline status'),
  ]);

  return { blocks, bookings };
}

export async function assertListingAvailable(listingId, startUtc, endUtc, excludeBookingId = null) {
  const { blocks, bookings } = await findConflictingBlocks(
    listingId,
    startUtc,
    endUtc,
    excludeBookingId
  );

  if (blocks.length > 0 || bookings.length > 0) {
    throw conflictError(
      'Selected dates overlap with an existing confirmed booking or unavailable period.',
      {
        conflictingBlocks: blocks.length,
        conflictingBookings: bookings.length,
      }
    );
  }
}

export async function getListingAvailability(listingId, { from, to } = {}) {
  const listing = await Listing.findById(listingId).select('_id owner status');
  if (!listing) throw notFoundError('Listing not found');

  const filter = { listing: listingId };
  if (from && to) {
    filter.start = { $lt: parseUtcDate(to, 'to') };
    filter.end = { $gt: parseUtcDate(from, 'from') };
  } else {
    filter.end = { $gte: new Date() };
  }

  const blocks = await AvailabilityBlock.find(filter)
    .select('start end type source reason createdAt')
    .sort({ start: 1 });

  return { blocks };
}

export async function createManualBlock(user, listingId, { start, end, reason }) {
  const listing = await Listing.findById(listingId);
  if (!listing) throw notFoundError('Listing not found');
  if (String(listing.owner) !== String(user._id)) {
    throw forbiddenError('Only the listing owner can manage availability.');
  }

  const startUtc = parseUtcDate(start, 'start');
  const endUtc = parseUtcDate(end, 'end');
  if (endUtc <= startUtc) {
    throw new AppError('Block end time must be after start time.', 400, 'INVALID_DATES');
  }

  const { bookings } = await findConflictingBlocks(listing._id, startUtc, endUtc);
  if (bookings.length > 0) {
    throw conflictError('Cannot block dates that overlap with a confirmed booking.');
  }

  const block = await AvailabilityBlock.create({
    listing: listing._id,
    start: startUtc,
    end: endUtc,
    type: AVAILABILITY_BLOCK_TYPES.MANUAL_BLOCK,
    source: 'LENDER_MANUAL',
    createdBy: user._id,
    reason,
  });

  return block;
}

export async function removeManualBlock(user, blockId) {
  const block = await AvailabilityBlock.findById(blockId);
  if (!block) throw notFoundError('Availability block not found');
  if (block.type !== AVAILABILITY_BLOCK_TYPES.MANUAL_BLOCK) {
    throw new AppError(
      'System booking blocks cannot be manually deleted.',
      400,
      'CANNOT_DELETE_BOOKING_BLOCK'
    );
  }
  if (String(block.createdBy) !== String(user._id)) {
    throw forbiddenError('You can only remove your own availability blocks.');
  }

  await block.deleteOne();
  return { deleted: true };
}

