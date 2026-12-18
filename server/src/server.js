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

const app = createApp();
const httpServer = http.createServer(app);

app.locals.ready = false;

initSocketServer(httpServer);

app.get('/health', (req, res) => {
  res.status(app.locals.ready ? 200 : 503).json({
    success: app.locals.ready,
    status: app.locals.ready ? 'ready' : 'initializing',
  });
});

async function initialize() {
  try {
    console.info('[STARTUP] Connecting to MongoDB...');

    await connectDB();
    console.info('[STARTUP] MongoDB connected.');

    await ensureInitialCategoriesAndSettings();
    console.info('[STARTUP] Database initialized.');

    await startBookingReminderScheduler();
    console.info('[STARTUP] Scheduler initialized.');

    app.locals.ready = true;
    console.info('[STARTUP] Application ready.');
  } catch (error) {
    console.error('[STARTUP ERROR]', error);
    process.exit(1);
  }
}

httpServer.listen(env.port, '0.0.0.0', () => {
  console.info(`[SERVER] Listening on port ${env.port}`);
  initialize();
});

async function shutdown() {
  console.info('[SHUTDOWN] Closing server...');

  app.locals.ready = false;

  await stopBookingReminderScheduler();

  httpServer.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);