import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import {
  uploadDocsMiddleware,
  uploadImagesMiddleware,
} from '../../middleware/upload.middleware.js';
import * as controller from './uploads.controller.js';

const router = Router();

router.use(authenticate);
router.post('/images', uploadImagesMiddleware.array('images', 6), controller.uploadPublicImages);
router.post('/private', uploadDocsMiddleware.array('files', 4), controller.uploadPrivateDocuments);
router.get('/private/:fileName', controller.servePrivateDocument);

export default router;

