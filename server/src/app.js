import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import { globalLimiter } from './middleware/rateLimit.middleware.js';
import { sanitizeRequest } from './middleware/sanitize.middleware.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';

import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import verificationRoutes from './modules/verification/verification.routes.js';
import categoriesRoutes from './modules/categories/categories.routes.js';
import pricingRoutes from './modules/pricing/pricing.routes.js';
import uploadsRoutes from './modules/uploads/uploads.routes.js';
import listingsRoutes from './modules/listings/listings.routes.js';
import availabilityRoutes from './modules/availability/availability.routes.js';
import bookingsRoutes from './modules/bookings/bookings.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import reviewsRoutes from './modules/reviews/reviews.routes.js';
import messagingRoutes from './modules/messaging/messaging.routes.js';
import supportRoutes from './modules/support/support.routes.js';
import disputesRoutes from './modules/disputes/disputes.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.frontendUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);
  app.use('/api', globalLimiter);

  // Public local uploads folder in dev only (private files stay behind authenticated route)
  if (!env.isProd) {
    app.use(
      '/uploads/public',
      express.static(path.resolve(__dirname, '../uploads/public'))
    );
  }

  app.get('/api/v1/health', (req, res) => {
    res.json({
      success: true,
      service: 'saajha-api',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/verification', verificationRoutes);
  app.use('/api/v1/categories', categoriesRoutes);
  app.use('/api/v1/pricing', pricingRoutes);
  app.use('/api/v1/uploads', uploadsRoutes);
  app.use('/api/v1/listings', listingsRoutes);
  app.use('/api/v1/availability', availabilityRoutes);
  app.use('/api/v1/bookings', bookingsRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/reviews', reviewsRoutes);
  app.use('/api/v1/messaging', messagingRoutes);
  app.use('/api/v1/support', supportRoutes);
  app.use('/api/v1/disputes', disputesRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

