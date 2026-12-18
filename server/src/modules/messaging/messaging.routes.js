import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import * as controller from './messaging.controller.js';

const router = Router();

router.use(authenticate);
router.get('/conversations', controller.list);
router.get('/booking/:bookingId', controller.byBooking);
router.get('/conversations/:id/messages', controller.messages);
router.post('/conversations/:id/messages', controller.send);
router.post('/conversations/:id/block', controller.toggleBlock);

export default router;

