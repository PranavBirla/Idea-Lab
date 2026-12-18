import { ROLES, SUPPORT_STATUSES } from '../../config/constants.js';
import { SupportTicket } from '../../models/SupportTicket.js';
import { generateRandomToken } from '../../utils/crypto.js';
import { forbiddenError, notFoundError } from '../../utils/AppError.js';
import { createNotification } from '../notifications/notifications.service.js';

function isStaff(user) {
  return [ROLES.ADMIN, ROLES.SUPPORT_AGENT, ROLES.MODERATOR].includes(user.role);
}

export async function createTicket(user, payload) {
  const ticketCode = `TKT-${Date.now().toString().slice(-6)}-${generateRandomToken(2).toUpperCase()}`;
  const ticket = await SupportTicket.create({
    ticketCode,
    user: user._id,
    booking: payload.bookingId || null,
    category: payload.category,
    subject: payload.subject,
    description: payload.description,
    attachments: payload.attachments || [],
    priority: payload.priority || 'MEDIUM',
  });

  await createNotification({
    userId: user._id,
    type: 'SUPPORT_TICKET_CREATED',
    title: `Support ticket ${ticketCode} opened`,
    message: `We received your request: "${payload.subject}".`,
    relatedEntity: { kind: 'SUPPORT', id: ticket._id },
    actionUrl: '/dashboard/support',
  });

  return ticket;
}

export async function listMyTickets(userId) {
  return SupportTicket.find({ user: userId })
    .populate('booking', 'bookingCode status')
    .sort({ createdAt: -1 });
}

export async function getTicket(user, ticketId) {
  const ticket = await SupportTicket.findById(ticketId)
    .populate('user', 'fullName username email')
    .populate('assignedTo', 'fullName username role')
    .populate('replies.author', 'fullName username role');
  if (!ticket) throw notFoundError('Support ticket not found');

  if (String(ticket.user._id) !== String(user._id) && !isStaff(user)) {
    throw forbiddenError('You cannot access this support ticket.');
  }
  return ticket;
}

export async function replyToTicket(user, ticketId, message) {
  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) throw notFoundError('Support ticket not found');

  const staff = isStaff(user);
  if (String(ticket.user) !== String(user._id) && !staff) {
    throw forbiddenError('You cannot reply to this support ticket.');
  }

  ticket.replies.push({
    author: user._id,
    message,
    isStaff: staff,
  });

  if (staff && ticket.status === SUPPORT_STATUSES.OPEN) {
    ticket.status = SUPPORT_STATUSES.IN_PROGRESS;
  }
  await ticket.save();

  if (staff) {
    await createNotification({
      userId: ticket.user,
      type: 'SUPPORT_REPLY',
      title: `Support update on ${ticket.ticketCode}`,
      message: message.slice(0, 120),
      relatedEntity: { kind: 'SUPPORT', id: ticket._id },
      actionUrl: '/dashboard/support',
      sendEmailFlag: true,
    });
  }

  return ticket;
}

