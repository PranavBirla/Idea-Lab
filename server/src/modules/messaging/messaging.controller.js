import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as messagingService from './messaging.service.js';

export const list = asyncHandler(async (req, res) => {
  const conversations = await messagingService.listUserConversations(req.user._id);
  return sendSuccess(res, { data: { conversations } });
});

export const byBooking = asyncHandler(async (req, res) => {
  const conversation = await messagingService.getOrCreateConversationByBooking(
    req.user,
    req.params.bookingId
  );
  return sendSuccess(res, { data: { conversation } });
});

export const messages = asyncHandler(async (req, res) => {
  const result = await messagingService.getConversationMessages(
    req.user,
    req.params.id
  );
  return sendSuccess(res, { data: result });
});

export const send = asyncHandler(async (req, res) => {
  const message = await messagingService.sendMessage(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, { statusCode: 201, data: { message } });
});

export const toggleBlock = asyncHandler(async (req, res) => {
  const result = await messagingService.toggleBlockConversation(
    req.user,
    req.params.id
  );
  return sendSuccess(res, {
    message: result.blocked ? 'Conversation blocked' : 'Conversation unblocked',
    data: result,
  });
});

