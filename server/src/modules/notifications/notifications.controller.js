import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { notFoundError } from '../../utils/AppError.js';
import * as notificationsService from './notifications.service.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const unreadOnly = req.query.unreadOnly === 'true';

  const result = await notificationsService.listUserNotifications(req.user._id, {
    page,
    limit,
    unreadOnly,
  });

  return sendSuccess(res, { data: result });
});

export const markRead = asyncHandler(async (req, res) => {
  const updated = await notificationsService.markNotificationRead(
    req.user._id,
    req.params.id
  );
  if (!updated) throw notFoundError('Notification not found');
  return sendSuccess(res, { message: 'Notification marked as read', data: updated });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await notificationsService.markAllNotificationsRead(req.user._id);
  return sendSuccess(res, { message: 'All notifications marked as read' });
});

