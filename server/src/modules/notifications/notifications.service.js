import { Notification } from '../../models/Notification.js';
import { User } from '../../models/User.js';
import { sendEmail } from '../../services/email.service.js';
import { emitToUser } from '../../services/socket.service.js';

/**
 * Centralized notification dispatcher supporting deduplication, in-app storage,
 * Socket.IO live push, and Resend email delivery with retry tracking.
 */
export async function createNotification({
  userId,
  type,
  title,
  message,
  relatedEntity = { kind: 'BOOKING', id: null },
  actionUrl = '',
  sendEmailFlag = false,
  emailSubject = null,
  emailHtml = null,
  dedupKey = null,
}) {
  if (!userId) return null;

  if (dedupKey) {
    const existing = await Notification.findOne({ dedupKey });
    if (existing) {
      return existing;
    }
  }

  let notification;
  try {
    notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      relatedEntity,
      actionUrl,
      ...(dedupKey ? { dedupKey } : {}),
      channels: {
        inApp: true,
        email: Boolean(sendEmailFlag),
      },
      emailDelivery: {
        status: sendEmailFlag ? 'PENDING' : 'NOT_APPLICABLE',
      },
    });
  } catch (err) {
    if (err?.code === 11000 && dedupKey) {
      return Notification.findOne({ dedupKey });
    }
    throw err;
  }

  emitToUser(userId, 'notification:new', {
    id: notification._id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    actionUrl: notification.actionUrl,
    createdAt: notification.createdAt,
  });

  if (sendEmailFlag) {
    const user = await User.findById(userId).select('email fullName');
    if (user?.email) {
      const result = await sendEmail({
        to: user.email,
        subject: emailSubject || title,
        html:
          emailHtml ||
          `<div style="font-family:sans-serif;color:#1F2421;line-height:1.5;">
            <p>Hi ${user.fullName},</p>
            <h3>${title}</h3>
            <p>${message}</p>
          </div>`,
        text: `${title}\n\n${message}`,
      });

      notification.emailDelivery.attempts += 1;
      notification.emailDelivery.lastAttemptAt = new Date();
      if (result.delivered) {
        notification.emailDelivery.status = 'SENT';
        notification.emailDelivery.providerId = result.providerId || '';
      } else {
        notification.emailDelivery.status = 'FAILED';
        notification.emailDelivery.error = result.error || 'Unknown delivery error';
      }
      await notification.save();
    }
  }

  return notification;
}

export async function listUserNotifications(userId, { page = 1, limit = 20, unreadOnly = false }) {
  const filter = { user: userId };
  if (unreadOnly) filter.isRead = false;

  const skip = (page - 1) * limit;
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);

  return { items, total, unreadCount, page, limit };
}

export async function markNotificationRead(userId, notificationId) {
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  return updated;
}

export async function markAllNotificationsRead(userId) {
  await Notification.updateMany(
    { user: userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  return { marked: true };
}

