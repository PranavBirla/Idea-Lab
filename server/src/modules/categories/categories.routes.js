import { Router } from 'express';
import * as controller from './categories.controller.js';

const router = Router();

router.get('/', controller.list);
router.get('/:id', controller.getOne);

export default router;

