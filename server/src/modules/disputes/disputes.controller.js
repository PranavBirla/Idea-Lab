import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as disputesService from './disputes.service.js';

export const create = asyncHandler(async (req, res) => {
  const dispute = await disputesService.createDispute(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Dispute opened and the other party has been notified',
    data: { dispute },
  });
});

export const myDisputes = asyncHandler(async (req, res) => {
  const disputes = await disputesService.listMyDisputes(req.user._id);
  return sendSuccess(res, { data: { disputes } });
});

export const getOne = asyncHandler(async (req, res) => {
  const dispute = await disputesService.getDispute(req.user, req.params.id);
  return sendSuccess(res, { data: { dispute } });
});

export const addStatement = asyncHandler(async (req, res) => {
  const dispute = await disputesService.addDisputeExplanation(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    message: 'Statement and evidence added',
    data: { dispute },
  });
});

export const reportUser = asyncHandler(async (req, res) => {
  const report = await disputesService.submitUserReport(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Report submitted for moderation review',
    data: { report },
  });
});

