import fs from 'fs';
import { ROLES } from '../../config/constants.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { AppError, forbiddenError, notFoundError } from '../../utils/AppError.js';
import { getPrivateUploadPath, uploadFileBuffer } from '../../services/storage.service.js';

export const uploadPublicImages = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) {
    throw new AppError('Select at least one image to upload.', 400, 'NO_FILES');
  }

  const uploaded = await Promise.all(
    files.map((file) =>
      uploadFileBuffer(file, { folder: 'saajha/listings', accessType: 'public' })
    )
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Images uploaded successfully',
    data: { files: uploaded },
  });
});

export const uploadPrivateDocuments = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) {
    throw new AppError('Select at least one file to upload.', 400, 'NO_FILES');
  }

  const uploaded = await Promise.all(
    files.map((file) =>
      uploadFileBuffer(file, { folder: 'saajha/private', accessType: 'private' })
    )
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Files uploaded securely',
    data: { files: uploaded },
  });
});

export const servePrivateDocument = asyncHandler(async (req, res) => {
  if (
    ![ROLES.ADMIN, ROLES.SUPPORT_AGENT, ROLES.MODERATOR].includes(req.user.role)
  ) {
    throw forbiddenError('Private documents can only be viewed by authorized staff.');
  }
  const filePath = getPrivateUploadPath(req.params.fileName);
  if (!fs.existsSync(filePath)) {
    throw notFoundError('Document not found');
  }
  return res.sendFile(filePath);
});

