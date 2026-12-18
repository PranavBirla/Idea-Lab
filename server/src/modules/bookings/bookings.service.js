import {
  ACCOUNT_STATUSES,
  AGREEMENT_VERSION,
  AVAILABILITY_BLOCK_TYPES,
  BOOKING_STATUSES,
  DEPOSIT_STATUSES,
  LISTING_STATUSES,
  PENDING_REQUEST_EXPIRY_HOURS,
} from '../../config/constants.js';
import { AvailabilityBlock } from '../../models/AvailabilityBlock.js';
import { Booking } from '../../models/Booking.js';
import { Conversation } from '../../models/Conversation.js';
import { Listing } from '../../models/Listing.js';
import { Payment } from '../../models/Payment.js';
import { PlatformSetting } from '../../models/PlatformSetting.js';
import { User } from '../../models/User.js';
import {
  AppError,
  conflictError,
  forbiddenError,
  notFoundError,
} from '../../utils/AppError.js';
import { computeAgreementHash, generateRandomToken } from '../../utils/crypto.js';
import { addHoursUtc, diffHours, formatIst, parseUtcDate } from '../../utils/date.js';
import { assertListingAvailable } from '../availability/availability.service.js';
import { createNotification } from '../notifications/notifications.service.js';
import { calculateRentalQuote } from '../pricing/pricing.service.js';
import { checkBookingVerificationEligibility } from '../verification/verification.service.js';

function isParticipant(booking, userId) {
  const uid = String(userId);
  return String(booking.lender?._id || booking.lender) === uid ||
    String(booking.borrower?._id || booking.borrower) === uid;
}

function isStaff(user) {
  return ['ADMIN', 'SUPPORT_AGENT', 'MODERATOR'].includes(user?.role);
}

function buildAgreementTerms(booking, listing, lender, borrower) {
  const summary = [
    `Agreement Version: ${AGREEMENT_VERSION}`,
    `Booking Code: ${booking.bookingCode}`,
    `Item: ${listing.title} (Est. Replacement Value: ₹${listing.estimatedReplacementValue})`,
    `Lender: ${lender.fullName} (@${lender.username})`,
    `Borrower: ${borrower.fullName} (@${borrower.username})`,
    `Rental Window (IST): ${formatIst(booking.requestedStart)} to ${formatIst(booking.requestedEnd)}`,
    `Rental Charge: ₹${booking.pricingSnapshot.rentalCharge} | Recorded Deposit Expectation: ₹${booking.pricingSnapshot.depositAmount}`,
    `Late Return Policy: ₹${booking.pricingSnapshot.lateFeePerHour}/hr after deadline (subject to mutual or support review).`,
    `Damage & Care: Borrower agrees to return the item in the documented handover condition with all listed accessories.`,
  ].join('\n');

  const hash = computeAgreementHash({
    bookingCode: booking.bookingCode,
    listingId: String(listing._id),
    lenderId: String(lender._id),
    borrowerId: String(borrower._id),
    start: booking.requestedStart.toISOString(),
    end: booking.requestedEnd.toISOString(),
    rentalCharge: booking.pricingSnapshot.rentalCharge,
    depositAmount: booking.pricingSnapshot.depositAmount,
    version: AGREEMENT_VERSION,
  });

  return { version: AGREEMENT_VERSION, hash, termsSummary: summary };
}

export async function createBookingRequest(borrower, { listingId, start, end, borrowerNote }) {
  if (borrower.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
    throw forbiddenError('Suspended accounts cannot create booking requests.');
  }

  const listing = await Listing.findById(listingId).populate('owner');
  if (!listing) throw notFoundError('Listing not found');

  if (listing.status !== LISTING_STATUSES.PUBLISHED) {
    throw new AppError(
      'This listing is not published and cannot accept booking requests.',
      400,
      'LISTING_NOT_PUBLISHED'
    );
  }

  if (String(listing.owner._id) === String(borrower._id)) {
    throw new AppError('You cannot borrow your own listing.', 400, 'SELF_BOOKING_FORBIDDEN');
  }

  await checkBookingVerificationEligibility(borrower, listing);

  const startUtc = parseUtcDate(start, 'start');
  const endUtc = parseUtcDate(end, 'end');
  if (startUtc < new Date(Date.now() - 10 * 60 * 1000)) {
    throw new AppError('Pickup date/time must be in the future.', 400, 'PAST_START_DATE');
  }

  // Check current availability (pending requests do not block, only confirmed blocks do)
  await assertListingAvailable(listing._id, startUtc, endUtc);

  const pricingSnapshot = await calculateRentalQuote({
    listing,
    startUtc,
    endUtc,
  });

  const settings = await PlatformSetting.findOne({ key: 'global' });
  const expiryHours = settings?.pendingRequestExpiryHours ?? PENDING_REQUEST_EXPIRY_HOURS;
  const expiresAt = new Date(
    Math.min(addHoursUtc(new Date(), expiryHours).getTime(), startUtc.getTime())
  );

  const bookingCode = `SJ-${Date.now().toString().slice(-6)}-${generateRandomToken(2).toUpperCase()}`;

  const booking = await Booking.create({
    bookingCode,
    listing: listing._id,
    lender: listing.owner._id,
    borrower: borrower._id,
    requestedStart: startUtc,
    requestedEnd: endUtc,
    returnDeadline: endUtc,
    expiresAt: expiresAt > new Date() ? expiresAt : addHoursUtc(new Date(), 4),
    borrowerNote: borrowerNote || '',
    pricingSnapshot,
    amounts: {
      rentalCharge: pricingSnapshot.rentalCharge,
      depositAmount: pricingSnapshot.depositAmount,
      extensionCharges: 0,
      lateFeeEvaluated: 0,
      totalFinalAmount: pricingSnapshot.rentalCharge,
    },
    depositStatus:
      pricingSnapshot.depositAmount > 0
        ? DEPOSIT_STATUSES.EXPECTED
        : DEPOSIT_STATUSES.NOT_REQUIRED,
    status: BOOKING_STATUSES.REQUESTED,
    statusHistory: [
      {
        status: BOOKING_STATUSES.REQUESTED,
        changedBy: borrower._id,
        reason: 'Booking request submitted',
      },
    ],
  });

  const agreementData = buildAgreementTerms(booking, listing, listing.owner, borrower);
  booking.agreement = {
    ...agreementData,
    borrowerAcceptedAt: new Date(),
  };
  await booking.save();

  // Create Phase 2 conversation container for the booking
  await Conversation.findOneAndUpdate(
    { booking: booking._id },
    {
      $setOnInsert: {
        booking: booking._id,
        listing: listing._id,
        participants: [listing.owner._id, borrower._id],
        lastMessageAt: new Date(),
        lastMessagePreview: 'Booking request created',
      },
    },
    { upsert: true }
  );

  await createNotification({
    userId: listing.owner._id,
    type: 'BOOKING_REQUESTED',
    title: `New borrow request for ${listing.title}`,
    message: `${borrower.fullName} requested "${listing.title}" from ${formatIst(startUtc)} to ${formatIst(endUtc)}.`,
    relatedEntity: { kind: 'BOOKING', id: booking._id },
    actionUrl: `/dashboard/bookings/${booking._id}`,
    sendEmailFlag: true,
    dedupKey: `booking_req_${booking._id}`,
  });

  return booking;
}

export async function getBookingDetails(user, bookingId) {
  const booking = await Booking.findById(bookingId)
    .populate({
      path: 'listing',
      select: '+pickupLocation.exactAddress',
      populate: { path: 'category', select: 'name slug' },
    })
    .populate('lender', 'fullName username email phone profile verification stats')
    .populate('borrower', 'fullName username email phone profile verification stats');

  if (!booking) throw notFoundError('Booking not found');
  if (!isParticipant(booking, user._id) && !isStaff(user)) {
    throw forbiddenError('You do not have permission to view this booking.');
  }

  const obj = booking.toObject();
  const revealExactPickup = [
    BOOKING_STATUSES.CONFIRMED,
    BOOKING_STATUSES.ACTIVE,
    BOOKING_STATUSES.RETURN_PENDING,
    BOOKING_STATUSES.COMPLETED,
    BOOKING_STATUSES.DISPUTED,
  ].includes(booking.status);

  const isLender = String(booking.lender._id) === String(user._id);
  if (!revealExactPickup && !isLender && !isStaff(user) && obj.listing?.pickupLocation) {
    delete obj.listing.pickupLocation.exactAddress;
    delete obj.listing.pickupLocation.exactCoordinates;
  }

  return obj;
}

export async function listMyBorrowingBookings(userId, status = null) {
  const filter = { borrower: userId };
  if (status) filter.status = status;
  return Booking.find(filter)
    .populate('listing', 'title images pickupLocation.area pickupLocation.city pricing')
    .populate('lender', 'fullName username profile verification stats')
    .sort({ createdAt: -1 });
}

export async function listIncomingLenderBookings(userId, status = null) {
  const filter = { lender: userId };
  if (status) filter.status = status;
  return Booking.find(filter)
    .populate('listing', 'title images pickupLocation.area pickupLocation.city pricing')
    .populate('borrower', 'fullName username profile verification stats')
    .sort({ createdAt: -1 });
}

export async function approveBookingRequest(lender, bookingId, lenderNote = '') {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (String(booking.lender) !== String(lender._id)) {
    throw forbiddenError('Only the lender can approve this request.');
  }
  if (booking.status !== BOOKING_STATUSES.REQUESTED) {
    throw new AppError(
      `Booking cannot be approved from status ${booking.status}.`,
      400,
      'INVALID_STATE_TRANSITION'
    );
  }
  if (booking.expiresAt && booking.expiresAt < new Date()) {
    booking.status = BOOKING_STATUSES.EXPIRED;
    booking.statusHistory.push({
      status: BOOKING_STATUSES.EXPIRED,
      changedBy: lender._id,
      reason: 'Pending request expired before approval',
    });
    await booking.save();
    throw new AppError('This booking request has expired.', 400, 'REQUEST_EXPIRED');
  }

  // Step 1: Revalidate availability on the backend
  await assertListingAvailable(
    booking.listing,
    booking.requestedStart,
    booking.returnDeadline,
    booking._id
  );

  // Step 2: Create reservation block & verify no concurrent overlapping block won a race
  const block = await AvailabilityBlock.create({
    listing: booking.listing,
    start: booking.requestedStart,
    end: booking.returnDeadline,
    type: AVAILABILITY_BLOCK_TYPES.BOOKING,
    source: 'SYSTEM_BOOKING',
    booking: booking._id,
    createdBy: lender._id,
    reason: `Confirmed booking ${booking.bookingCode}`,
  });

  const concurrentOverlap = await AvailabilityBlock.findOne({
    listing: booking.listing,
    _id: { $ne: block._id },
    start: { $lt: booking.returnDeadline },
    end: { $gt: booking.requestedStart },
  });

  if (concurrentOverlap) {
    await block.deleteOne();
    throw conflictError(
      'Another booking was just confirmed for overlapping dates. Approval blocked.'
    );
  }

  const now = new Date();
  booking.status = BOOKING_STATUSES.CONFIRMED;
  booking.approvedAt = now;
  booking.confirmedAt = now;
  if (lenderNote) booking.lenderNote = lenderNote;
  booking.agreement.lenderAcceptedAt = now;
  booking.statusHistory.push(
    {
      status: BOOKING_STATUSES.APPROVED,
      changedBy: lender._id,
      reason: 'Approved by lender',
      changedAt: now,
    },
    {
      status: BOOKING_STATUSES.CONFIRMED,
      changedBy: lender._id,
      reason: 'Dates reserved and booking confirmed',
      changedAt: now,
    }
  );
  await booking.save();

  await Listing.updateOne({ _id: booking.listing }, { $inc: { bookingsCount: 1 } });

  await Promise.all([
    createNotification({
      userId: booking.borrower,
      type: 'BOOKING_CONFIRMED',
      title: `Booking confirmed: ${booking.pricingSnapshot.listingTitle}`,
      message: `Your rental (${booking.bookingCode}) is confirmed for ${formatIst(booking.requestedStart)} to ${formatIst(booking.returnDeadline)}.`,
      relatedEntity: { kind: 'BOOKING', id: booking._id },
      actionUrl: `/dashboard/bookings/${booking._id}`,
      sendEmailFlag: true,
      dedupKey: `booking_confirmed_b_${booking._id}`,
    }),
    createNotification({
      userId: booking.lender,
      type: 'BOOKING_CONFIRMED',
      title: `You confirmed ${booking.bookingCode}`,
      message: `Dates have been blocked on your calendar for ${booking.pricingSnapshot.listingTitle}.`,
      relatedEntity: { kind: 'BOOKING', id: booking._id },
      actionUrl: `/dashboard/bookings/${booking._id}`,
      dedupKey: `booking_confirmed_l_${booking._id}`,
    }),
  ]);

  return booking;
}

export async function rejectBookingRequest(lender, bookingId, reason) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (String(booking.lender) !== String(lender._id)) {
    throw forbiddenError('Only the lender can reject this request.');
  }
  if (booking.status !== BOOKING_STATUSES.REQUESTED) {
    throw new AppError(
      `Only pending requests can be rejected (current: ${booking.status}).`,
      400,
      'INVALID_STATE_TRANSITION'
    );
  }

  booking.status = BOOKING_STATUSES.REJECTED;
  booking.lenderNote = reason || 'Declined by lender';
  booking.statusHistory.push({
    status: BOOKING_STATUSES.REJECTED,
    changedBy: lender._id,
    reason: booking.lenderNote,
  });
  await booking.save();

  await createNotification({
    userId: booking.borrower,
    type: 'BOOKING_REJECTED',
    title: `Request declined: ${booking.pricingSnapshot.listingTitle}`,
    message: `Your request ${booking.bookingCode} was declined. Reason: ${booking.lenderNote}`,
    relatedEntity: { kind: 'BOOKING', id: booking._id },
    actionUrl: `/dashboard/bookings/${booking._id}`,
    sendEmailFlag: true,
    dedupKey: `booking_rejected_${booking._id}`,
  });

  return booking;
}

export async function cancelBooking(user, bookingId, reason) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (!isParticipant(booking, user._id) && !isStaff(user)) {
    throw forbiddenError('Only booking participants can cancel this booking.');
  }

  const cancellable = [
    BOOKING_STATUSES.REQUESTED,
    BOOKING_STATUSES.APPROVED,
    BOOKING_STATUSES.CONFIRMED,
  ];
  if (!cancellable.includes(booking.status)) {
    throw new AppError(
      `Cannot cancel booking in ${booking.status} status. Open a dispute or support ticket if needed.`,
      400,
      'CANNOT_CANCEL_BOOKING'
    );
  }

  booking.status = BOOKING_STATUSES.CANCELLED;
  booking.cancelledAt = new Date();
  booking.cancelledBy = user._id;
  booking.cancellationReason = reason || 'Cancelled';
  booking.statusHistory.push({
    status: BOOKING_STATUSES.CANCELLED,
    changedBy: user._id,
    reason: booking.cancellationReason,
  });
  await booking.save();

  await AvailabilityBlock.deleteMany({ booking: booking._id });

  const otherParty =
    String(booking.lender) === String(user._id) ? booking.borrower : booking.lender;
  await createNotification({
    userId: otherParty,
    type: 'BOOKING_CANCELLED',
    title: `Booking cancelled: ${booking.bookingCode}`,
    message: `${user.fullName} cancelled booking ${booking.bookingCode}. Reason: ${booking.cancellationReason}`,
    relatedEntity: { kind: 'BOOKING', id: booking._id },
    actionUrl: `/dashboard/bookings/${booking._id}`,
    sendEmailFlag: true,
  });

  return booking;
}

export async function confirmPickupHandover(user, bookingId, evidenceInput) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (!isParticipant(booking, user._id)) {
    throw forbiddenError('Only booking participants can confirm pickup.');
  }

  if (booking.status !== BOOKING_STATUSES.CONFIRMED) {
    throw new AppError(
      `Pickup handover requires CONFIRMED status (current: ${booking.status}).`,
      400,
      'INVALID_STATE_TRANSITION'
    );
  }

  const now = new Date();
  const isLender = String(booking.lender) === String(user._id);
  const isBorrower = String(booking.borrower) === String(user._id);

  if (!booking.pickupEvidence) {
    booking.pickupEvidence = {
      condition: evidenceInput.condition,
      photographs: evidenceInput.photographs,
      accessoriesConfirmed: evidenceInput.accessoriesConfirmed,
      existingDamageNotes: evidenceInput.existingDamageNotes,
      recordedBy: user._id,
      recordedAt: now,
    };
  } else {
    if (evidenceInput.photographs?.length) {
      booking.pickupEvidence.photographs.push(...evidenceInput.photographs);
    }
    if (evidenceInput.existingDamageNotes) {
      booking.pickupEvidence.existingDamageNotes =
        [booking.pickupEvidence.existingDamageNotes, evidenceInput.existingDamageNotes]
          .filter(Boolean)
          .join(' | ');
    }
  }

  if (isLender) {
    booking.pickupConfirmedByLenderAt = now;
    booking.pickupEvidence.lenderAcknowledgedAt = now;
  }
  if (isBorrower) {
    booking.pickupConfirmedByBorrowerAt = now;
    booking.pickupEvidence.borrowerAcknowledgedAt = now;
    if (!booking.agreement.borrowerAcceptedAt) {
      booking.agreement.borrowerAcceptedAt = now;
    }
  }

  if (booking.pickupConfirmedByLenderAt && booking.pickupConfirmedByBorrowerAt) {
    booking.status = BOOKING_STATUSES.ACTIVE;
    booking.pickupConfirmedAt = now;
    booking.actualPickupAt = now;
    booking.statusHistory.push({
      status: BOOKING_STATUSES.ACTIVE,
      changedBy: user._id,
      reason: 'Both parties confirmed pickup handover',
      changedAt: now,
    });
  }

  await booking.save();
  return booking;
}

export async function confirmReturnHandover(user, bookingId, evidenceInput) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (!isParticipant(booking, user._id)) {
    throw forbiddenError('Only booking participants can confirm return.');
  }

  if (
    ![BOOKING_STATUSES.ACTIVE, BOOKING_STATUSES.RETURN_PENDING].includes(booking.status)
  ) {
    throw new AppError(
      `Return cannot be recorded from status ${booking.status}.`,
      400,
      'INVALID_STATE_TRANSITION'
    );
  }

  const now = new Date();
  const isLender = String(booking.lender) === String(user._id);
  const isBorrower = String(booking.borrower) === String(user._id);

  if (!booking.returnEvidence) {
    booking.returnEvidence = {
      condition: evidenceInput.condition,
      photographs: evidenceInput.photographs,
      accessoriesConfirmed: evidenceInput.accessoriesConfirmed,
      existingDamageNotes: evidenceInput.existingDamageNotes,
      recordedBy: user._id,
      recordedAt: now,
    };
  } else if (evidenceInput.photographs?.length) {
    booking.returnEvidence.photographs.push(...evidenceInput.photographs);
  }

  if (isBorrower) {
    booking.returnConfirmedByBorrowerAt = now;
    booking.returnEvidence.borrowerAcknowledgedAt = now;
    if (!booking.returnInitiatedAt) booking.returnInitiatedAt = now;
    if (booking.status === BOOKING_STATUSES.ACTIVE) {
      booking.status = BOOKING_STATUSES.RETURN_PENDING;
      booking.statusHistory.push({
        status: BOOKING_STATUSES.RETURN_PENDING,
        changedBy: user._id,
        reason: 'Borrower initiated return',
        changedAt: now,
      });
    }
  }

  if (isLender) {
    booking.returnConfirmedByLenderAt = now;
    booking.returnEvidence.lenderAcknowledgedAt = now;
  }

  // If both confirmed (or lender confirms after borrower initiated), complete the booking
  if (booking.returnConfirmedByLenderAt && booking.returnConfirmedByBorrowerAt) {
    await finalizeBookingCompletion(booking, user._id);
  }

  await booking.save();
  return booking;
}

async function finalizeBookingCompletion(booking, actorId) {
  const now = new Date();
  booking.actualReturnAt = now;
  booking.completedAt = now;
  booking.status = BOOKING_STATUSES.COMPLETED;

  if (now > booking.returnDeadline) {
    const overdueHrs = Math.ceil(diffHours(booking.returnDeadline, now));
    booking.overdueStatus = {
      isOverdue: true,
      markedOverdueAt: booking.overdueStatus?.markedOverdueAt || now,
      overdueHours: overdueHrs,
    };
    // Evaluate late fee for record transparency; never auto-charge without payment mechanism
    booking.amounts.lateFeeEvaluated =
      overdueHrs * (booking.pricingSnapshot.lateFeePerHour || 0);
  }

  if (booking.depositStatus === DEPOSIT_STATUSES.RECORDED) {
    booking.depositStatus = DEPOSIT_STATUSES.REFUND_PENDING;
  }

  booking.statusHistory.push({
    status: BOOKING_STATUSES.COMPLETED,
    changedBy: actorId,
    reason: 'Both parties confirmed item return',
    changedAt: now,
  });

  await AvailabilityBlock.deleteMany({ booking: booking._id });
  await Promise.all([
    User.updateOne({ _id: booking.lender }, { $inc: { 'stats.completedRentalsAsLender': 1 } }),
    User.updateOne(
      { _id: booking.borrower },
      { $inc: { 'stats.completedRentalsAsBorrower': 1 } }
    ),
    createNotification({
      userId: booking.borrower,
      type: 'BOOKING_COMPLETED',
      title: `Rental completed: ${booking.bookingCode}`,
      message: 'Please leave a review for your lender to help the Bhopal community.',
      relatedEntity: { kind: 'BOOKING', id: booking._id },
      actionUrl: `/dashboard/bookings/${booking._id}`,
    }),
    createNotification({
      userId: booking.lender,
      type: 'BOOKING_COMPLETED',
      title: `Rental completed: ${booking.bookingCode}`,
      message: 'Item return confirmed! Leave a review for your borrower.',
      relatedEntity: { kind: 'BOOKING', id: booking._id },
      actionUrl: `/dashboard/bookings/${booking._id}`,
    }),
  ]);
}

export async function completeBookingByLender(lender, bookingId) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (String(booking.lender) !== String(lender._id)) {
    throw forbiddenError('Only the lender can mark a return as completed.');
  }
  if (
    ![BOOKING_STATUSES.ACTIVE, BOOKING_STATUSES.RETURN_PENDING].includes(booking.status)
  ) {
    throw new AppError(
      `Booking cannot be completed from status ${booking.status}.`,
      400,
      'INVALID_STATE_TRANSITION'
    );
  }
  if (!booking.returnConfirmedByLenderAt) {
    booking.returnConfirmedByLenderAt = new Date();
  }
  if (!booking.returnConfirmedByBorrowerAt) {
    booking.returnConfirmedByBorrowerAt = new Date();
  }
  await finalizeBookingCompletion(booking, lender._id);
  await booking.save();
  return booking;
}

export async function requestExtension(borrower, bookingId, { requestedNewEnd, reason }) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (String(booking.borrower) !== String(borrower._id)) {
    throw forbiddenError('Only the borrower can request an extension.');
  }
  if (![BOOKING_STATUSES.CONFIRMED, BOOKING_STATUSES.ACTIVE].includes(booking.status)) {
    throw new AppError(
      'Extensions can only be requested for confirmed or active rentals.',
      400,
      'INVALID_STATE_FOR_EXTENSION'
    );
  }

  const newEndUtc = parseUtcDate(requestedNewEnd, 'requestedNewEnd');
  if (newEndUtc <= booking.returnDeadline) {
    throw new AppError(
      'Extension end time must be later than current return deadline.',
      400,
      'INVALID_EXTENSION_DATE'
    );
  }

  // Check availability for the extension slice
  await assertListingAvailable(
    booking.listing,
    booking.returnDeadline,
    newEndUtc,
    booking._id
  );

  const additionalHours = Math.ceil(diffHours(booking.returnDeadline, newEndUtc));
  const listing = await Listing.findById(booking.listing);
  const dailyRate =
    listing?.pricing?.isFree
      ? 0
      : listing?.pricing?.daily ||
        booking.pricingSnapshot.unitRate ||
        0;
  const hourlyApprox =
    listing?.pricing?.isFree
      ? 0
      : listing?.pricing?.hourly || Math.max(10, Math.round(dailyRate / 24));
  const additionalCharge =
    additionalHours >= 24 && dailyRate > 0
      ? Math.ceil(additionalHours / 24) * dailyRate
      : additionalHours * hourlyApprox;

  booking.extensionRequests.push({
    requestedNewEnd: newEndUtc,
    additionalHours,
    additionalCharge,
    reason: reason || '',
    status: 'PENDING',
  });
  await booking.save();

  await createNotification({
    userId: booking.lender,
    type: 'EXTENSION_REQUESTED',
    title: `Extension requested for ${booking.bookingCode}`,
    message: `${borrower.fullName} requested an extension until ${formatIst(newEndUtc)} (+₹${additionalCharge}).`,
    relatedEntity: { kind: 'BOOKING', id: booking._id },
    actionUrl: `/dashboard/bookings/${booking._id}`,
    sendEmailFlag: true,
  });

  return booking;
}

export async function respondToExtension(lender, bookingId, extId, action) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (String(booking.lender) !== String(lender._id)) {
    throw forbiddenError('Only the lender can respond to extension requests.');
  }

  const ext = booking.extensionRequests.id(extId);
  if (!ext || ext.status !== 'PENDING') {
    throw notFoundError('Pending extension request not found');
  }

  if (action === 'REJECT') {
    ext.status = 'REJECTED';
    ext.respondedAt = new Date();
    ext.respondedBy = lender._id;
    await booking.save();
    await createNotification({
      userId: booking.borrower,
      type: 'EXTENSION_REJECTED',
      title: `Extension declined for ${booking.bookingCode}`,
      message: 'Your extension request was declined. Please follow the original return deadline.',
      relatedEntity: { kind: 'BOOKING', id: booking._id },
      actionUrl: `/dashboard/bookings/${booking._id}`,
    });
    return booking;
  }

  // Revalidate availability before extending
  await assertListingAvailable(
    booking.listing,
    booking.returnDeadline,
    ext.requestedNewEnd,
    booking._id
  );

  ext.status = 'APPROVED';
  ext.respondedAt = new Date();
  ext.respondedBy = lender._id;

  booking.returnDeadline = ext.requestedNewEnd;
  booking.requestedEnd = ext.requestedNewEnd;
  booking.amounts.extensionCharges += ext.additionalCharge;
  booking.amounts.totalFinalAmount += ext.additionalCharge;
  if (booking.overdueStatus?.isOverdue && ext.requestedNewEnd > new Date()) {
    booking.overdueStatus.isOverdue = false;
  }
  await booking.save();

  await AvailabilityBlock.updateOne(
    { booking: booking._id },
    { $set: { end: ext.requestedNewEnd } }
  );

  await createNotification({
    userId: booking.borrower,
    type: 'EXTENSION_APPROVED',
    title: `Extension approved for ${booking.bookingCode}`,
    message: `New return deadline: ${formatIst(ext.requestedNewEnd)}.`,
    relatedEntity: { kind: 'BOOKING', id: booking._id },
    actionUrl: `/dashboard/bookings/${booking._id}`,
    sendEmailFlag: true,
  });

  return booking;
}

export async function updateDepositRecord(user, bookingId, { depositStatus, notes, transactionReference, provider }) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (!isParticipant(booking, user._id) && !isStaff(user)) {
    throw forbiddenError('Not authorized for this booking.');
  }
  if (booking.status === BOOKING_STATUSES.COMPLETED && !isStaff(user)) {
    // Allow refund update right after completion only by lender
    if (
      String(booking.lender) !== String(user._id) ||
      depositStatus !== DEPOSIT_STATUSES.REFUNDED
    ) {
      throw forbiddenError('Completed booking records cannot be modified arbitrarily.');
    }
  }

  booking.depositStatus = depositStatus;
  if (notes) booking.depositNotes = notes;
  await booking.save();

  // Only create Payment record if a confirmed external reference was provided
  if (transactionReference && [DEPOSIT_STATUSES.RECORDED, DEPOSIT_STATUSES.REFUNDED].includes(depositStatus)) {
    await Payment.create({
      booking: booking._id,
      payer: depositStatus === DEPOSIT_STATUSES.REFUNDED ? booking.lender : booking.borrower,
      payee: depositStatus === DEPOSIT_STATUSES.REFUNDED ? booking.borrower : booking.lender,
      amount: booking.amounts.depositAmount,
      provider: provider || 'DIRECT_RECORD',
      reference: transactionReference,
      type: depositStatus === DEPOSIT_STATUSES.REFUNDED ? 'REFUND' : 'DEPOSIT',
      status: depositStatus === DEPOSIT_STATUSES.REFUNDED ? 'REFUNDED' : 'CONFIRMED',
      confirmedAt: new Date(),
      recordedBy: user._id,
      notes: notes || '',
    });
  }

  return booking;
}

export async function acceptAgreement(user, bookingId) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  if (!isParticipant(booking, user._id)) {
    throw forbiddenError('Only booking participants can accept the rental agreement.');
  }

  const now = new Date();
  if (String(booking.borrower) === String(user._id)) {
    booking.agreement.borrowerAcceptedAt = now;
  }
  if (String(booking.lender) === String(user._id)) {
    booking.agreement.lenderAcceptedAt = now;
  }
  await booking.save();
  return booking;
}

