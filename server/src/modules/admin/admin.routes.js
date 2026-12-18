import { Router } from 'express';
import { ROLES } from '../../config/constants.js';
import { authenticate, requireRole } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './admin.controller.js';
import {
  moderateListingSchema,
  resolveDisputeSchema,
  reviewReportSchema,
  reviewVerificationSchema,
  updateSettingsSchema,
  updateTicketAdminSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  upsertCategorySchema,
} from './admin.validation.js';

const router = Router();

router.use(authenticate);
router.use(requireRole(ROLES.ADMIN, ROLES.MODERATOR, ROLES.SUPPORT_AGENT));

router.get('/overview', controller.overview);
router.get('/users', controller.users);
router.patch(
  '/users/:id/status',
  requireRole(ROLES.ADMIN, ROLES.MODERATOR),
  validate(updateUserStatusSchema),
  controller.updateUserStatus
);
router.patch(
  '/users/:id/role',
  requireRole(ROLES.ADMIN),
  validate(updateUserRoleSchema),
  controller.updateUserRole
);

router.get('/listings', controller.listings);
router.patch(
  '/listings/:id/moderate',
  requireRole(ROLES.ADMIN, ROLES.MODERATOR),
  validate(moderateListingSchema),
  controller.moderateListing
);

router.get('/bookings', controller.bookings);

router.get('/verifications', controller.verifications);
router.patch(
  '/verifications/:id',
  requireRole(ROLES.ADMIN, ROLES.MODERATOR),
  validate(reviewVerificationSchema),
  controller.reviewVerification
);

router.get('/disputes', controller.disputes);
router.patch(
  '/disputes/:id',
  requireRole(ROLES.ADMIN, ROLES.SUPPORT_AGENT),
  validate(resolveDisputeSchema),
  controller.resolveDispute
);

router.get('/tickets', controller.tickets);
router.patch(
  '/tickets/:id',
  requireRole(ROLES.ADMIN, ROLES.SUPPORT_AGENT),
  validate(updateTicketAdminSchema),
  controller.updateTicket
);

router.get('/reports', controller.reports);
router.patch(
  '/reports/:id',
  requireRole(ROLES.ADMIN, ROLES.MODERATOR),
  validate(reviewReportSchema),
  controller.reviewReport
);

router.post(
  '/categories',
  requireRole(ROLES.ADMIN),
  validate(upsertCategorySchema),
  controller.createCategory
);
router.patch(
  '/categories/:id',
  requireRole(ROLES.ADMIN),
  validate(upsertCategorySchema.partial()),
  controller.updateCategory
);

router.get('/settings', requireRole(ROLES.ADMIN), controller.getSettings);
router.patch(
  '/settings',
  requireRole(ROLES.ADMIN),
  validate(updateSettingsSchema),
  controller.updateSettings
);

router.get('/audit-logs', requireRole(ROLES.ADMIN), controller.auditLogs);

export default router;

