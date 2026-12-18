import http from 'http';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureInitialCategoriesAndSettings } from './seeds/seedCategories.js';
import { initSocketServer } from './services/socket.service.js';
import {
  startBookingReminderScheduler,
  stopBookingReminderScheduler,
} from './jobs/bookingReminders.job.js';

async function bootstrap() {
  await connectDB();
  await ensureInitialCategoriesAndSettings();

  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  await startBookingReminderScheduler();

  httpServer.listen(env.port, () => {
    console.info(`Saajha API server listening on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async () => {
    await stopBookingReminderScheduler();
    httpServer.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});

