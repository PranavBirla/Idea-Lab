import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import * as controller from './notifications.controller.js';

const router = Router();

router.use(authenticate);
router.get('/', controller.getMyNotifications);
router.patch('/read-all', controller.markAllRead);
router.patch('/:id/read', controller.markRead);

export default router;

