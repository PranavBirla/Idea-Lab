import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './disputes.controller.js';
import {
  addDisputeStatementSchema,
  createDisputeSchema,
  createUserReportSchema,
} from './disputes.validation.js';

const router = Router();

router.use(authenticate);
router.post('/', validate(createDisputeSchema), controller.create);
router.get('/my-disputes', controller.myDisputes);
router.post('/report-user', validate(createUserReportSchema), controller.reportUser);
router.get('/:id', controller.getOne);
router.post('/:id/statement', validate(addDisputeStatementSchema), controller.addStatement);

export default router;

