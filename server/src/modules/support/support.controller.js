import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as supportService from './support.service.js';

export const create = asyncHandler(async (req, res) => {
  const ticket = await supportService.createTicket(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Support ticket submitted',
    data: { ticket },
  });
});

export const myTickets = asyncHandler(async (req, res) => {
  const tickets = await supportService.listMyTickets(req.user._id);
  return sendSuccess(res, { data: { tickets } });
});

export const getOne = asyncHandler(async (req, res) => {
  const ticket = await supportService.getTicket(req.user, req.params.id);
  return sendSuccess(res, { data: { ticket } });
});

export const reply = asyncHandler(async (req, res) => {
  const ticket = await supportService.replyToTicket(
    req.user,
    req.params.id,
    req.body.message
  );
  return sendSuccess(res, { message: 'Reply added', data: { ticket } });
});

