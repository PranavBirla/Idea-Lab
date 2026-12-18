import {
  ACCOUNT_STATUSES,
  BOOKING_STATUSES,
  DISPUTE_STATUSES,
  LISTING_STATUSES,
  SUPPORT_STATUSES,
  VERIFICATION_STATUSES,
  VERIFICATION_TYPES,
} from '../../config/constants.js';
import { AuditLog } from '../../models/AuditLog.js';
import { Booking } from '../../models/Booking.js';
import { Category } from '../../models/Category.js';
import { Dispute } from '../../models/Dispute.js';
import { Listing } from '../../models/Listing.js';
import { PlatformSetting } from '../../models/PlatformSetting.js';
import { SupportTicket } from '../../models/SupportTicket.js';
import { User } from '../../models/User.js';
import { UserReport } from '../../models/UserReport.js';
import { VerificationRecord } from '../../models/VerificationRecord.js';
import { recordAuditLog } from '../../services/audit.service.js';
import { notFoundError } from '../../utils/AppError.js';
import { createNotification } from '../notifications/notifications.service.js';

export async function getDashboardOverview() {
  const [
    totalUsers,
    verifiedUsers,
    suspendedUsers,
    totalListings,
    activeListings,
    flaggedListings,
    requestedBookings,
    confirmedBookings,
    activeRentals,
    completedRentals,
    cancelledBookings,
    overdueRentals,
    openDisputes,
    pendingVerifications,
    openTickets,
    openReports,
    listingsByCategory,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ 'verification.emailVerified': true }),
    User.countDocuments({ accountStatus: ACCOUNT_STATUSES.SUSPENDED }),
    Listing.countDocuments({ status: { $ne: LISTING_STATUSES.ARCHIVED } }),
    Listing.countDocuments({ status: LISTING_STATUSES.PUBLISHED }),
    Listing.countDocuments({ status: LISTING_STATUSES.UNDER_REVIEW }),
    Booking.countDocuments({ status: BOOKING_STATUSES.REQUESTED }),
    Booking.countDocuments({ status: BOOKING_STATUSES.CONFIRMED }),
    Booking.countDocuments({ status: BOOKING_STATUSES.ACTIVE }),
    Booking.countDocuments({ status: BOOKING_STATUSES.COMPLETED }),
    Booking.countDocuments({ status: BOOKING_STATUSES.CANCELLED }),
    Booking.countDocuments({ 'overdueStatus.isOverdue': true, status: BOOKING_STATUSES.ACTIVE }),
    Dispute.countDocuments({
      status: { $in: [DISPUTE_STATUSES.OPEN, DISPUTE_STATUSES.EVIDENCE_COLLECTION, DISPUTE_STATUSES.UNDER_REVIEW, DISPUTE_STATUSES.ESCALATED] },
    }),
    VerificationRecord.countDocuments({ status: VERIFICATION_STATUSES.PENDING }),
    SupportTicket.countDocuments({
      status: { $in: [SUPPORT_STATUSES.OPEN, SUPPORT_STATUSES.IN_PROGRESS] },
    }),
    UserReport.countDocuments({ status: { $in: ['OPEN', 'UNDER_REVIEW'] } }),
    Listing.aggregate([
      { $match: { status: { $ne: LISTING_STATUSES.ARCHIVED } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      { $project: { name: '$cat.name', count: 1 } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    users: { total: totalUsers, verified: verifiedUsers, suspended: suspendedUsers },
    listings: { total: totalListings, active: activeListings, underReview: flaggedListings },
    bookings: {
      requested: requestedBookings,
      confirmed: confirmedBookings,
      active: activeRentals,
      completed: completedRentals,
      cancelled: cancelledBookings,
      overdue: overdueRentals,
    },
    operations: {
      openDisputes,
      pendingVerifications,
      openTickets,
      openReports,
    },
    listingsByCategory,
  };
}

export async function listUsers({ q = '', status = '', role = '' } = {}) {
  const filter = {};
  if (status) filter.accountStatus = status;
  if (role) filter.role = role;
  if (q) {
    filter.$or = [
      { fullName: new RegExp(q, 'i') },
      { email: new RegExp(q, 'i') },
      { username: new RegExp(q, 'i') },
    ];
  }
  return User.find(filter).sort({ createdAt: -1 }).limit(100);
}

export async function updateUserAccountStatus(actor, userId, { accountStatus, reason }, ip) {
  const user = await User.findById(userId).select('+tokenVersion');
  if (!user) throw notFoundError('User not found');

  user.accountStatus = accountStatus;
  user.suspensionReason = reason || '';
  if (accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
    user.tokenVersion = (user.tokenVersion || 0) + 1; // Invalidate sessions immediately
  }
  await user.save();

  await recordAuditLog({
    actor,
    action: 'USER_STATUS_UPDATED',
    targetType: 'User',
    targetId: user._id,
    details: { accountStatus, reason },
    ipAddress: ip,
  });

  await createNotification({
    userId: user._id,
    type: 'ACCOUNT_STATUS_CHANGED',
    title: `Account status updated to ${accountStatus}`,
    message: reason || `Your account status is now ${accountStatus}.`,
    relatedEntity: { kind: 'USER', id: user._id },
  });

  return user.toSelf();
}

export async function updateUserRole(actor, userId, role, ip) {
  const user = await User.findById(userId);
  if (!user) throw notFoundError('User not found');
  const previousRole = user.role;
  user.role = role;
  await user.save();

  await recordAuditLog({
    actor,
    action: 'USER_ROLE_UPDATED',
    targetType: 'User',
    targetId: user._id,
    details: { previousRole, newRole: role },
    ipAddress: ip,
  });

  return user.toSelf();
}

export async function listModerationListings({ status = '' } = {}) {
  const filter = status ? { status } : { status: { $ne: LISTING_STATUSES.ARCHIVED } };
  return Listing.find(filter)
    .populate('owner', 'fullName username email verification')
    .populate('category', 'name slug')
    .sort({ 'moderationFlag.flagged': -1, createdAt: -1 })
    .limit(100);
}

export async function moderateListing(actor, listingId, { status, reason }, ip) {
  const listing = await Listing.findById(listingId);
  if (!listing) throw notFoundError('Listing not found');

  listing.status = status;
  listing.moderationFlag = {
    flagged: status === LISTING_STATUSES.UNDER_REVIEW || status === LISTING_STATUSES.REJECTED,
    reason: reason || listing.moderationFlag?.reason || '',
    reviewedBy: actor._id,
    reviewedAt: new Date(),
  };
  await listing.save();

  await recordAuditLog({
    actor,
    action: 'LISTING_MODERATED',
    targetType: 'Listing',
    targetId: listing._id,
    details: { status, reason },
    ipAddress: ip,
  });

  await createNotification({
    userId: listing.owner,
    type: 'LISTING_MODERATION',
    title: `Listing "${listing.title}" status: ${status}`,
    message: reason || `Your listing status was updated to ${status}.`,
    relatedEntity: { kind: 'LISTING', id: listing._id },
    actionUrl: `/listings/${listing._id}`,
    sendEmailFlag: true,
  });

  return listing;
}

export async function listAllBookings({ status = '' } = {}) {
  const filter = status ? { status } : {};
  return Booking.find(filter)
    .populate('listing', 'title pickupLocation.area')
    .populate('lender', 'fullName username email')
    .populate('borrower', 'fullName username email')
    .sort({ createdAt: -1 })
    .limit(100);
}

export async function listVerificationRequests({ status = '' } = {}) {
  const filter = status ? { status } : {};
  return VerificationRecord.find(filter)
    .populate('user', 'fullName username email phone profile.city verification')
    .populate('reviewer', 'fullName username')
    .sort({ createdAt: -1 })
    .limit(100);
}

export async function reviewVerificationRequest(actor, recordId, { status, reviewNote }, ip) {
  const record = await VerificationRecord.findById(recordId);
  if (!record) throw notFoundError('Verification record not found');

  record.status = status;
  record.reviewer = actor._id;
  record.reviewNote = reviewNote || '';
  record.reviewedAt = new Date();
  await record.save();

  const user = await User.findById(record.user);
  if (user) {
    if (record.type === VERIFICATION_TYPES.IDENTITY) user.verification.identityStatus = status;
    if (record.type === VERIFICATION_TYPES.COLLEGE_ID) user.verification.collegeIdStatus = status;
    if (record.type === VERIFICATION_TYPES.ADDRESS) user.verification.addressStatus = status;
    if (record.type === VERIFICATION_TYPES.HIGH_VALUE) user.verification.highValueStatus = status;
    await user.save();

    await createNotification({
      userId: user._id,
      type: 'VERIFICATION_UPDATED',
      title: `Verification ${status.replace('_', ' ')}`,
      message:
        reviewNote ||
        `Your ${record.type.replace('_', ' ')} verification status is now ${status}.`,
      relatedEntity: { kind: 'VERIFICATION', id: record._id },
      actionUrl: '/dashboard/verification',
      sendEmailFlag: true,
    });
  }

  await recordAuditLog({
    actor,
    action: 'VERIFICATION_REVIEWED',
    targetType: 'VerificationRecord',
    targetId: record._id,
    details: { type: record.type, status, reviewNote },
    ipAddress: ip,
  });

  return record;
}

export async function listDisputesAdmin({ status = '' } = {}) {
  const filter = status ? { status } : {};
  return Dispute.find(filter)
    .populate('booking', 'bookingCode status pricingSnapshot.listingTitle amounts')
    .populate('raisedBy', 'fullName username email')
    .populate('againstUser', 'fullName username email')
    .populate('assignedTo', 'fullName username')
    .sort({ createdAt: -1 })
    .limit(100);
}

export async function resolveDisputeAdmin(actor, disputeId, { status, summary, depositGuidance }, ip) {
  const dispute = await Dispute.findById(disputeId);
  if (!dispute) throw notFoundError('Dispute not found');

  dispute.status = status;
  if (!dispute.assignedTo) dispute.assignedTo = actor._id;

  if ([DISPUTE_STATUSES.RESOLVED, DISPUTE_STATUSES.CLOSED].includes(status)) {
    dispute.resolution = {
      summary: summary || 'Reviewed and closed by support team.',
      depositGuidance: depositGuidance || '',
      resolvedBy: actor._id,
      resolvedAt: new Date(),
      disclaimer:
        'Internal platform support resolution based on submitted records; not a legal or judicial determination.',
    };
  }
  await dispute.save();

  await recordAuditLog({
    actor,
    action: 'DISPUTE_UPDATED',
    targetType: 'Dispute',
    targetId: dispute._id,
    details: { status, summary, depositGuidance },
    ipAddress: ip,
  });

  await Promise.all([
    createNotification({
      userId: dispute.raisedBy,
      type: 'DISPUTE_UPDATED',
      title: `Dispute ${dispute.disputeCode}: ${status}`,
      message: summary || `Dispute status updated to ${status}.`,
      relatedEntity: { kind: 'DISPUTE', id: dispute._id },
      actionUrl: `/dashboard/bookings/${dispute.booking}`,
      sendEmailFlag: true,
    }),
    createNotification({
      userId: dispute.againstUser,
      type: 'DISPUTE_UPDATED',
      title: `Dispute ${dispute.disputeCode}: ${status}`,
      message: summary || `Dispute status updated to ${status}.`,
      relatedEntity: { kind: 'DISPUTE', id: dispute._id },
      actionUrl: `/dashboard/bookings/${dispute.booking}`,
      sendEmailFlag: true,
    }),
  ]);

  return dispute;
}

export async function listSupportTicketsAdmin({ status = '' } = {}) {
  const filter = status ? { status } : {};
  return SupportTicket.find(filter)
    .populate('user', 'fullName username email')
    .populate('assignedTo', 'fullName username')
    .sort({ createdAt: -1 })
    .limit(100);
}

export async function updateSupportTicketAdmin(actor, ticketId, { status, priority, assignedToMe }, ip) {
  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) throw notFoundError('Support ticket not found');

  if (status) {
    ticket.status = status;
    if (status === SUPPORT_STATUSES.RESOLVED) ticket.resolvedAt = new Date();
  }
  if (priority) ticket.priority = priority;
  if (assignedToMe) ticket.assignedTo = actor._id;
  await ticket.save();

  await recordAuditLog({
    actor,
    action: 'SUPPORT_TICKET_UPDATED',
    targetType: 'SupportTicket',
    targetId: ticket._id,
    details: { status, priority, assignedToMe },
    ipAddress: ip,
  });

  return ticket;
}

export async function listUserReportsAdmin() {
  return UserReport.find({})
    .populate('reporter', 'fullName username')
    .populate('reportedUser', 'fullName username accountStatus')
    .populate('listing', 'title status')
    .sort({ createdAt: -1 })
    .limit(100);
}

export async function reviewUserReportAdmin(actor, reportId, { status, resolutionNote }, ip) {
  const report = await UserReport.findById(reportId);
  if (!report) throw notFoundError('Report not found');

  report.status = status;
  report.resolutionNote = resolutionNote || '';
  report.reviewedBy = actor._id;
  report.reviewedAt = new Date();
  await report.save();

  await recordAuditLog({
    actor,
    action: 'USER_REPORT_REVIEWED',
    targetType: 'UserReport',
    targetId: report._id,
    details: { status, resolutionNote },
    ipAddress: ip,
  });

  return report;
}

export async function upsertCategoryAdmin(actor, categoryId, payload, ip) {
  const slug =
    payload.slug ||
    payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  let category;
  if (categoryId) {
    category = await Category.findByIdAndUpdate(
      categoryId,
      { $set: { ...payload, slug } },
      { new: true }
    );
    if (!category) throw notFoundError('Category not found');
  } else {
    category = await Category.create({ ...payload, slug });
  }

  await recordAuditLog({
    actor,
    action: categoryId ? 'CATEGORY_UPDATED' : 'CATEGORY_CREATED',
    targetType: 'Category',
    targetId: category._id,
    details: { name: category.name, slug: category.slug },
    ipAddress: ip,
  });

  return category;
}

export async function getPlatformSettings() {
  let settings = await PlatformSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = await PlatformSetting.create({ key: 'global' });
  }
  return settings;
}

export async function updatePlatformSettings(actor, payload, ip) {
  const settings = await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    { $set: { ...payload, updatedBy: actor._id } },
    { new: true, upsert: true }
  );

  await recordAuditLog({
    actor,
    action: 'PLATFORM_SETTINGS_UPDATED',
    targetType: 'PlatformSetting',
    targetId: settings._id,
    details: payload,
    ipAddress: ip,
  });

  return settings;
}

export async function listAuditLogs({ page = 1, limit = 50 } = {}) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    AuditLog.find({})
      .populate('actor', 'fullName username email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments({}),
  ]);
  return { items, total, page, limit };
}

