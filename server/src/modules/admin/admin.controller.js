import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as adminService from './admin.service.js';

export const overview = asyncHandler(async (req, res) => {
  const data = await adminService.getDashboardOverview();
  return sendSuccess(res, { data });
});

export const users = asyncHandler(async (req, res) => {
  const items = await adminService.listUsers(req.query);
  return sendSuccess(res, { data: { items } });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserAccountStatus(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  return sendSuccess(res, { message: 'User status updated', data: { user } });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserRole(
    req.user,
    req.params.id,
    req.body.role,
    req.ip
  );
  return sendSuccess(res, { message: 'User role updated', data: { user } });
});

export const listings = asyncHandler(async (req, res) => {
  const items = await adminService.listModerationListings(req.query);
  return sendSuccess(res, { data: { items } });
});

export const moderateListing = asyncHandler(async (req, res) => {
  const listing = await adminService.moderateListing(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  return sendSuccess(res, { message: 'Listing moderation saved', data: { listing } });
});

export const bookings = asyncHandler(async (req, res) => {
  const items = await adminService.listAllBookings(req.query);
  return sendSuccess(res, { data: { items } });
});

export const verifications = asyncHandler(async (req, res) => {
  const items = await adminService.listVerificationRequests(req.query);
  return sendSuccess(res, { data: { items } });
});

export const reviewVerification = asyncHandler(async (req, res) => {
  const record = await adminService.reviewVerificationRequest(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  return sendSuccess(res, { message: 'Verification decision saved', data: { record } });
});

export const disputes = asyncHandler(async (req, res) => {
  const items = await adminService.listDisputesAdmin(req.query);
  return sendSuccess(res, { data: { items } });
});

export const resolveDispute = asyncHandler(async (req, res) => {
  const dispute = await adminService.resolveDisputeAdmin(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  return sendSuccess(res, { message: 'Dispute updated', data: { dispute } });
});

export const tickets = asyncHandler(async (req, res) => {
  const items = await adminService.listSupportTicketsAdmin(req.query);
  return sendSuccess(res, { data: { items } });
});

export const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await adminService.updateSupportTicketAdmin(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  return sendSuccess(res, { message: 'Support ticket updated', data: { ticket } });
});

export const reports = asyncHandler(async (req, res) => {
  const items = await adminService.listUserReportsAdmin();
  return sendSuccess(res, { data: { items } });
});

export const reviewReport = asyncHandler(async (req, res) => {
  const report = await adminService.reviewUserReportAdmin(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  return sendSuccess(res, { message: 'User report reviewed', data: { report } });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await adminService.upsertCategoryAdmin(
    req.user,
    null,
    req.body,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Category created',
    data: { category },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await adminService.upsertCategoryAdmin(
    req.user,
    req.params.id,
    req.body,
    req.ip
  );
  return sendSuccess(res, { message: 'Category updated', data: { category } });
});

export const getSettings = asyncHandler(async (req, res) => {
  const settings = await adminService.getPlatformSettings();
  return sendSuccess(res, { data: { settings } });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await adminService.updatePlatformSettings(
    req.user,
    req.body,
    req.ip
  );
  return sendSuccess(res, { message: 'Platform settings updated', data: { settings } });
});

export const auditLogs = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const data = await adminService.listAuditLogs({ page, limit });
  return sendSuccess(res, { data });
});

