import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './support.controller.js';
import { createTicketSchema, replyTicketSchema } from './support.validation.js';

const router = Router();

router.use(authenticate);
router.post('/', validate(createTicketSchema), controller.create);
router.get('/my-tickets', controller.myTickets);
router.get('/:id', controller.getOne);
router.post('/:id/reply', validate(replyTicketSchema), controller.reply);

export default router;

