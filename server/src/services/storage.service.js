import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { generateRandomToken } from '../utils/crypto.js';
import { AppError } from '../utils/AppError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

const hasCloudinary = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

function extensionFromMime(mime) {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'application/pdf':
      return 'pdf';
    default:
      return 'bin';
  }
}

export async function uploadFileBuffer(
  file,
  { folder = 'saajha/listings', accessType = 'public' } = {}
) {
  if (!file || !file.buffer) {
    throw new AppError('No file provided for upload', 400, 'VALIDATION_ERROR');
  }

  if (hasCloudinary) {
    const resourceType = file.mimetype === 'application/pdf' ? 'raw' : 'image';
    const uniqueName = `${Date.now()}-${generateRandomToken(6)}`;
    const uploadOptions = {
      folder,
      public_id: uniqueName,
      resource_type: resourceType,
      type: accessType === 'private' ? 'authenticated' : 'upload',
      ...(resourceType === 'image'
        ? { transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }] }
        : {}),
    };

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(uploadOptions, (err, res) => {
        if (err) return reject(err);
        resolve(res);
      });
      stream.end(file.buffer);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      mimeType: file.mimetype,
    };
  }

  if (env.isProd) {
    throw new AppError(
      'Cloudinary credentials are required for uploads in production.',
      500,
      'STORAGE_NOT_CONFIGURED'
    );
  }

  // Safe local upload fallback for development/testing
  const subDir = accessType === 'private' ? 'private' : 'public';
  const targetDir = path.join(LOCAL_UPLOAD_DIR, subDir);
  await fs.mkdir(targetDir, { recursive: true });
  const ext = extensionFromMime(file.mimetype);
  const fileName = `${Date.now()}-${generateRandomToken(6)}.${ext}`;
  const fullPath = path.join(targetDir, fileName);
  await fs.writeFile(fullPath, file.buffer);

  return {
    url: accessType === 'private' ? `/api/v1/uploads/private/${fileName}` : `/uploads/public/${fileName}`,
    publicId: `${subDir}/${fileName}`,
    mimeType: file.mimetype,
  };
}

export function getPrivateUploadPath(fileName) {
  const safeName = path.basename(fileName);
  return path.join(LOCAL_UPLOAD_DIR, 'private', safeName);
}

