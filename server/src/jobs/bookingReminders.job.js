import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../config/env.js';
import { BOOKING_STATUSES } from '../config/constants.js';
import { Booking } from '../models/Booking.js';
import { diffHours, formatIst } from '../utils/date.js';
import { createNotification } from '../modules/notifications/notifications.service.js';

/**
 * Processes return reminders (24h, 3h, at deadline), overdue evaluation,
 * and pending request expiration.
 */
export async function processBookingRemindersTick() {
  const now = new Date();

  // 1. Expire stale pending requests
  const expiredRequests = await Booking.find({
    status: BOOKING_STATUSES.REQUESTED,
    expiresAt: { $lte: now },
  });

  for (const booking of expiredRequests) {
    booking.status = BOOKING_STATUSES.EXPIRED;
    booking.statusHistory.push({
      status: BOOKING_STATUSES.EXPIRED,
      reason: 'Pending request expired automatically',
      changedAt: now,
    });
    await booking.save();

    await createNotification({
      userId: booking.borrower,
      type: 'BOOKING_EXPIRED',
      title: `Request expired: ${booking.bookingCode}`,
      message: `Your borrow request for ${booking.pricingSnapshot.listingTitle} expired before lender approval.`,
      relatedEntity: { kind: 'BOOKING', id: booking._id },
      actionUrl: `/dashboard/bookings/${booking._id}`,
      dedupKey: `booking_expired_${booking._id}`,
    });
  }

  // 2. Reminders & overdue check for CONFIRMED / ACTIVE / RETURN_PENDING rentals
  const ongoing = await Booking.find({
    status: {
      $in: [BOOKING_STATUSES.CONFIRMED, BOOKING_STATUSES.ACTIVE, BOOKING_STATUSES.RETURN_PENDING],
    },
  });

  for (const booking of ongoing) {
    const hrsLeft = diffHours(now, booking.returnDeadline);

    const notifyBoth = async (milestoneKey, title, message, sendEmail = false) => {
      await Promise.all([
        createNotification({
          userId: booking.borrower,
          type: `REMINDER_${milestoneKey}`,
          title,
          message,
          relatedEntity: { kind: 'BOOKING', id: booking._id },
          actionUrl: `/dashboard/bookings/${booking._id}`,
          sendEmailFlag: sendEmail,
          dedupKey: `rem_${milestoneKey}_b_${booking._id}`,
        }),
        createNotification({
          userId: booking.lender,
          type: `REMINDER_${milestoneKey}`,
          title,
          message,
          relatedEntity: { kind: 'BOOKING', id: booking._id },
          actionUrl: `/dashboard/bookings/${booking._id}`,
          sendEmailFlag: sendEmail,
          dedupKey: `rem_${milestoneKey}_l_${booking._id}`,
        }),
      ]);
    };

    if (hrsLeft <= 24 && hrsLeft > 3) {
      await notifyBoth(
        '24H',
        `Return reminder (24h): ${booking.bookingCode}`,
        `Item "${booking.pricingSnapshot.listingTitle}" is due back on ${formatIst(booking.returnDeadline)}.`
      );
    } else if (hrsLeft <= 3 && hrsLeft > 0) {
      await notifyBoth(
        '3H',
        `Return reminder (3h): ${booking.bookingCode}`,
        `Return deadline for "${booking.pricingSnapshot.listingTitle}" is at ${formatIst(booking.returnDeadline)}.`,
        true
      );
    } else if (hrsLeft <= 0 && hrsLeft > -1) {
      await notifyBoth(
        'DEADLINE',
        `Return deadline reached: ${booking.bookingCode}`,
        `The scheduled return time for "${booking.pricingSnapshot.listingTitle}" has been reached.`,
        true
      );
    } else if (hrsLeft <= -1) {
      const overdueHours = Math.ceil(Math.abs(hrsLeft));
      booking.overdueStatus = {
        isOverdue: true,
        markedOverdueAt: booking.overdueStatus?.markedOverdueAt || now,
        overdueHours,
      };
      booking.amounts.lateFeeEvaluated =
        overdueHours * (booking.pricingSnapshot?.lateFeePerHour || 0);
      await booking.save();

      await notifyBoth(
        'OVERDUE',
        `Overdue rental alert: ${booking.bookingCode}`,
        `"${booking.pricingSnapshot.listingTitle}" is overdue by ${overdueHours} hour(s). Please coordinate return immediately or contact support.`,
        true
      );
    }
  }
}

let fallbackInterval = null;
let bullQueue = null;
let bullWorker = null;

export async function startBookingReminderScheduler() {
  if (env.isTest) return;

  if (env.redisUrl) {
    try {
      const connection = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });
      bullQueue = new Queue('booking-reminders', { connection });
      bullWorker = new Worker(
        'booking-reminders',
        async () => {
          await processBookingRemindersTick();
        },
        { connection }
      );

      await bullQueue.add(
        'check-reminders',
        {},
        {
          repeat: { every: 5 * 60 * 1000 }, // every 5 minutes
          removeOnComplete: true,
          removeOnFail: 20,
        }
      );
      console.info('[JOBS] BullMQ booking reminder scheduler started with Redis.');
      return;
    } catch (err) {
      console.warn('[JOBS] Redis/BullMQ unavailable, falling back to in-process scheduler:', err.message);
    }
  }

  fallbackInterval = setInterval(() => {
    processBookingRemindersTick().catch((err) => {
      console.error('[REMINDER_JOB_ERROR]', err.message);
    });
  }, 5 * 60 * 1000);
}

export async function stopBookingReminderScheduler() {
  if (fallbackInterval) clearInterval(fallbackInterval);
  if (bullWorker) await bullWorker.close();
  if (bullQueue) await bullQueue.close();
}

