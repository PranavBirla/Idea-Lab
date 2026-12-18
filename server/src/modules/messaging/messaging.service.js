import { Conversation } from '../../models/Conversation.js';
import { Message } from '../../models/Message.js';
import { Booking } from '../../models/Booking.js';
import { emitToConversation, emitToUser } from '../../services/socket.service.js';
import { AppError, forbiddenError, notFoundError } from '../../utils/AppError.js';
import { createNotification } from '../notifications/notifications.service.js';

export async function listUserConversations(userId) {
  const conversations = await Conversation.find({ participants: userId })
    .populate('participants', 'fullName username profile.avatarUrl verification')
    .populate('listing', 'title images')
    .populate('booking', 'bookingCode status requestedStart returnDeadline')
    .sort({ lastMessageAt: -1 })
    .lean();

  const withUnread = await Promise.all(
    conversations.map(async (conv) => {
      const unreadCount = await Message.countDocuments({
        conversation: conv._id,
        sender: { $ne: userId },
        'readBy.user': { $ne: userId },
      });
      return { ...conv, unreadCount };
    })
  );

  return withUnread;
}

export async function getOrCreateConversationByBooking(user, bookingId) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw notFoundError('Booking not found');
  const uid = String(user._id);
  if (String(booking.lender) !== uid && String(booking.borrower) !== uid) {
    throw forbiddenError('Only booking participants can access this conversation.');
  }

  let conv = await Conversation.findOne({ booking: booking._id })
    .populate('participants', 'fullName username profile.avatarUrl verification')
    .populate('listing', 'title images')
    .populate('booking', 'bookingCode status');

  if (!conv) {
    conv = await Conversation.create({
      booking: booking._id,
      listing: booking.listing,
      participants: [booking.lender, booking.borrower],
    });
    conv = await conv.populate([
      { path: 'participants', select: 'fullName username profile.avatarUrl verification' },
      { path: 'listing', select: 'title images' },
      { path: 'booking', select: 'bookingCode status' },
    ]);
  }
  return conv;
}

export async function getConversationMessages(user, conversationId) {
  const conv = await Conversation.findById(conversationId);
  if (!conv) throw notFoundError('Conversation not found');
  if (!conv.participants.some((p) => String(p) === String(user._id))) {
    throw forbiddenError('Only conversation participants can read messages.');
  }

  // Mark unread messages as read
  await Message.updateMany(
    {
      conversation: conv._id,
      sender: { $ne: user._id },
      'readBy.user': { $ne: user._id },
    },
    { $push: { readBy: { user: user._id, readAt: new Date() } } }
  );

  const messages = await Message.find({ conversation: conv._id })
    .populate('sender', 'fullName username profile.avatarUrl')
    .sort({ createdAt: 1 });

  return { conversation: conv, messages };
}

export async function sendMessage(user, conversationId, { content, attachments = [] }) {
  const conv = await Conversation.findById(conversationId);
  if (!conv) throw notFoundError('Conversation not found');
  if (!conv.participants.some((p) => String(p) === String(user._id))) {
    throw forbiddenError('Only conversation participants can send messages.');
  }
  if (conv.blockedBy?.length > 0) {
    throw new AppError('Messaging is blocked in this conversation.', 403, 'CONVERSATION_BLOCKED');
  }
  if (!content?.trim() && attachments.length === 0) {
    throw new AppError('Message content or attachment is required.', 400, 'EMPTY_MESSAGE');
  }

  const msg = await Message.create({
    conversation: conv._id,
    sender: user._id,
    content: (content || '').trim(),
    attachments,
    readBy: [{ user: user._id, readAt: new Date() }],
  });

  conv.lastMessageAt = new Date();
  conv.lastMessagePreview = content?.trim()
    ? content.trim().slice(0, 100)
    : '[Attachment]';
  await conv.save();

  const populated = await msg.populate('sender', 'fullName username profile.avatarUrl');
  emitToConversation(conv._id, 'message:new', populated);

  const recipientId = conv.participants.find((p) => String(p) !== String(user._id));
  if (recipientId) {
    emitToUser(recipientId, 'message:incoming', {
      conversationId: conv._id,
      message: populated,
    });
    await createNotification({
      userId: recipientId,
      type: 'NEW_MESSAGE',
      title: `New message from ${user.fullName}`,
      message: conv.lastMessagePreview,
      relatedEntity: { kind: 'MESSAGE', id: conv._id },
      actionUrl: `/dashboard/messages?conversation=${conv._id}`,
    });
  }

  return populated;
}

export async function toggleBlockConversation(user, conversationId) {
  const conv = await Conversation.findById(conversationId);
  if (!conv) throw notFoundError('Conversation not found');
  if (!conv.participants.some((p) => String(p) === String(user._id))) {
    throw forbiddenError('Access denied');
  }

  const alreadyBlocked = conv.blockedBy.some((id) => String(id) === String(user._id));
  if (alreadyBlocked) {
    conv.blockedBy = conv.blockedBy.filter((id) => String(id) !== String(user._id));
  } else {
    conv.blockedBy.push(user._id);
  }
  await conv.save();
  return { blocked: !alreadyBlocked };
}

