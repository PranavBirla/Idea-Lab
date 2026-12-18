import multer from 'multer';
import {
  ALLOWED_DOC_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from '../config/constants.js';
import { AppError } from '../utils/AppError.js';

const memoryStorage = multer.memoryStorage();

export const uploadImagesMiddleware = multer({
  storage: memoryStorage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 6,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        new AppError(
          'Only JPEG, PNG, and WEBP image files are allowed.',
          400,
          'INVALID_FILE_TYPE'
        )
      );
    }
    return cb(null, true);
  },
});

export const uploadDocsMiddleware = multer({
  storage: memoryStorage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 4,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_DOC_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        new AppError(
          'Only JPEG, PNG, WEBP, and PDF files are allowed.',
          400,
          'INVALID_FILE_TYPE'
        )
      );
    }
    return cb(null, true);
  },
});

