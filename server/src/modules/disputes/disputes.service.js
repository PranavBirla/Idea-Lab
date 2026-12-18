import {
  BOOKING_STATUSES,
  DEPOSIT_STATUSES,
  DISPUTE_STATUSES,
  ROLES,
} from '../../config/constants.js';
import { Booking } from '../../models/Booking.js';
import { Dispute } from '../../models/Dispute.js';
import { UserReport } from '../../models/UserReport.js';
import { AppError, forbiddenError, notFoundError } from '../../utils/AppError.js';
import { generateRandomToken } from '../../utils/crypto.js';
import { createNotification } from '../notifications/notifications.service.js';

function isStaff(user) {
  return [ROLES.ADMIN, ROLES.SUPPORT_AGENT, ROLES.MODERATOR].includes(user.role);
}

export async function createDispute(user, { bookingId, category, description, evidence }) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');

  const uid = String(user._id);
  const isLender = String(booking.lender) === uid;
  const isBorrower = String(booking.borrower) === uid;

  if (!isLender && !isBorrower) {
    throw forbiddenError('Only booking participants can raise a dispute.');
  }

  if (
    [BOOKING_STATUSES.REQUESTED, BOOKING_STATUSES.REJECTED, BOOKING_STATUSES.EXPIRED].includes(
      booking.status
    )
  ) {
    throw new AppError(
      'Disputes can only be raised for confirmed, active, returned, or completed rentals.',
      400,
      'INVALID_BOOKING_FOR_DISPUTE'
    );
  }

  const againstUser = isLender ? booking.borrower : booking.lender;
  const disputeCode = `DSP-${Date.now().toString().slice(-6)}-${generateRandomToken(2).toUpperCase()}`;

  const dispute = await Dispute.create({
    disputeCode,
    booking: booking._id,
    raisedBy: user._id,
    againstUser,
    category,
    description,
    evidence: (evidence || []).map((ev) => ({ ...ev, submittedBy: user._id })),
    explanations: [{ user: user._id, statement: description }],
    status: DISPUTE_STATUSES.OPEN,
  });

  booking.status = BOOKING_STATUSES.DISPUTED;
  if (booking.amounts?.depositAmount > 0) {
    booking.depositStatus = DEPOSIT_STATUSES.UNDER_DISPUTE;
  }
  booking.statusHistory.push({
    status: BOOKING_STATUSES.DISPUTED,
    changedBy: user._id,
    reason: `Dispute ${disputeCode} opened (${category})`,
  });
  await booking.save();

  await createNotification({
    userId: againstUser,
    type: 'DISPUTE_OPENED',
    title: `Dispute opened on booking ${booking.bookingCode}`,
    message: `A dispute (${disputeCode}) was opened regarding ${category.replace(/_/g, ' ')}. Please submit your explanation and evidence.`,
    relatedEntity: { kind: 'DISPUTE', id: dispute._id },
    actionUrl: `/dashboard/bookings/${booking._id}`,
    sendEmailFlag: true,
  });

  return dispute;
}

export async function listMyDisputes(userId) {
  return Dispute.find({
    $or: [{ raisedBy: userId }, { againstUser: userId }],
  })
    .populate('booking', 'bookingCode status pricingSnapshot.listingTitle')
    .populate('raisedBy', 'fullName username')
    .populate('againstUser', 'fullName username')
    .sort({ createdAt: -1 });
}

export async function getDispute(user, disputeId) {
  const dispute = await Dispute.findById(disputeId)
    .populate('booking', 'bookingCode status pricingSnapshot amounts requestedStart returnDeadline')
    .populate('raisedBy', 'fullName username profile.avatarUrl')
    .populate('againstUser', 'fullName username profile.avatarUrl')
    .populate('assignedTo', 'fullName username role')
    .populate('explanations.user', 'fullName username');

  if (!dispute) throw notFoundError('Dispute not found');
  const uid = String(user._id);
  if (
    String(dispute.raisedBy._id) !== uid &&
    String(dispute.againstUser._id) !== uid &&
    !isStaff(user)
  ) {
    throw forbiddenError('You do not have access to this dispute.');
  }
  return dispute;
}

export async function addDisputeExplanation(user, disputeId, { statement, evidence }) {
  const dispute = await Dispute.findById(disputeId);
  if (!dispute) throw notFoundError('Dispute not found');

  const uid = String(user._id);
  if (
    String(dispute.raisedBy) !== uid &&
    String(dispute.againstUser) !== uid &&
    !isStaff(user)
  ) {
    throw forbiddenError('Only dispute parties can submit statements.');
  }

  dispute.explanations.push({ user: user._id, statement });
  if (evidence?.length) {
    dispute.evidence.push(
      ...evidence.map((ev) => ({ ...ev, submittedBy: user._id }))
    );
  }
  if (dispute.status === DISPUTE_STATUSES.OPEN) {
    dispute.status = DISPUTE_STATUSES.EVIDENCE_COLLECTION;
  }
  await dispute.save();
  return dispute;
}

export async function submitUserReport(reporter, payload) {
  if (String(reporter._id) === String(payload.reportedUserId)) {
    throw new AppError('You cannot report yourself.', 400, 'SELF_REPORT_FORBIDDEN');
  }

  const report = await UserReport.create({
    reporter: reporter._id,
    reportedUser: payload.reportedUserId,
    listing: payload.listingId || null,
    booking: payload.bookingId || null,
    category: payload.category,
    reason: payload.reason,
  });

  return report;
}

