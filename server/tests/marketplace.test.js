import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { ensureInitialCategoriesAndSettings } from '../src/seeds/seedCategories.js';
import { processBookingRemindersTick } from '../src/jobs/bookingReminders.job.js';
import { User } from '../src/models/User.js';
import { Booking } from '../src/models/Booking.js';
import { Notification } from '../src/models/Notification.js';

let server;
let baseUrl;
let mongodProc = null;
let tempDbPath = null;

async function startLocalMongodIfNeeded() {
  if (process.env.TEST_MONGO_URI) {
    return process.env.TEST_MONGO_URI;
  }

  const mongodExe = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
  tempDbPath = await fs.mkdtemp(path.join(os.tmpdir(), 'saajha-test-db-'));

  await new Promise((resolve, reject) => {
    mongodProc = spawn(mongodExe, [
      '--dbpath',
      tempDbPath,
      '--port',
      '27018',
      '--bind_ip',
      '127.0.0.1',
    ]);

    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve();
      }
    }, 3000);

    mongodProc.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      if (!settled && text.includes('Waiting for connections')) {
        settled = true;
        clearTimeout(timeout);
        resolve();
      }
    });

    mongodProc.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        reject(err);
      }
    });
  });

  return 'mongodb://127.0.0.1:27018/saajha_test';
}

function createCookieClient() {
  let cookie = '';
  return async function request(method, urlPath, body = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;

    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      cookie = setCookie.split(';')[0];
    }

    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }
    return { status: res.status, json };
  };
}

test.before(async () => {
  const uri = await startLocalMongodIfNeeded();
  await connectDB(uri);
  await ensureInitialCategoriesAndSettings();

  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  if (mongodProc) {
    mongodProc.kill();
  }
  if (tempDbPath) {
    await fs.rm(tempDbPath, { recursive: true, force: true }).catch(() => {});
  }
});

test('Full P2P marketplace workflow: auth, verification, listings, pricing, conflicts, lifecycle, reviews, admin', async () => {
  const lenderClient = createCookieClient();
  const borrowerClient = createCookieClient();
  const secondBorrowerClient = createCookieClient();
  const adminClient = createCookieClient();

  // 1. Register Lender & verify email; reject self-assigned ADMIN role
  const regLender = await lenderClient('POST', '/auth/register', {
    fullName: 'Aarav Lender',
    email: 'lender.test@saajha.in',
    password: 'Password123',
    phone: '9826011111',
    city: 'Bhopal',
    area: 'Arera Colony',
    role: 'ADMIN', // Must be ignored
    termsAccepted: true,
  });
  assert.equal(regLender.status, 201);
  assert.equal(regLender.json.data.user.role, 'USER');
  const lenderVerifyToken = regLender.json.data.devVerificationToken;
  assert.ok(lenderVerifyToken);

  const verifyLender = await lenderClient('POST', '/auth/verify-email', {
    token: lenderVerifyToken,
  });
  assert.equal(verifyLender.status, 200);
  assert.equal(verifyLender.json.data.user.verification.emailVerified, true);

  // 2. Register Borrower (initially unverified email)
  const regBorrower = await borrowerClient('POST', '/auth/register', {
    fullName: 'Priya Borrower',
    email: 'borrower.test@saajha.in',
    password: 'Password123',
    city: 'Bhopal',
    area: 'Kolar Road',
    termsAccepted: true,
  });
  assert.equal(regBorrower.status, 201);
  const borrowerVerifyToken = regBorrower.json.data.devVerificationToken;

  // Register second borrower
  const regB2 = await secondBorrowerClient('POST', '/auth/register', {
    fullName: 'Kabir Second',
    email: 'borrower2.test@saajha.in',
    password: 'Password123',
    city: 'Bhopal',
    area: 'MP Nagar',
    termsAccepted: true,
  });
  assert.equal(regB2.status, 201);
  await secondBorrowerClient('POST', '/auth/verify-email', {
    token: regB2.json.data.devVerificationToken,
  });

  // 3. Categories seeded
  const catRes = await lenderClient('GET', '/categories');
  assert.equal(catRes.status, 200);
  const categories = catRes.json.data.categories;
  assert.equal(categories.length, 13);
  const cameraCat = categories.find((c) => c.slug === 'cameras-and-photography');
  const homeCat = categories.find((c) => c.slug === 'home-appliances');
  assert.ok(cameraCat && homeCat);

  // 4. Restricted / prohibited listing must be blocked
  const prohibitedRes = await lenderClient('POST', '/listings', {
    title: 'Vintage Firearm Collection',
    description: 'Listing a firearm for display purposes in Bhopal neighborhood.',
    category: cameraCat._id,
    condition: 'GOOD',
    estimatedReplacementValue: 5000,
    pricing: { isFree: false, daily: 200 },
    securityDeposit: 500,
    minDurationHours: 4,
    maxDurationDays: 7,
    pickupLocation: { city: 'Bhopal', area: 'Arera Colony', exactAddress: 'Secret House 12' },
  });
  assert.equal(prohibitedRes.status, 400);
  assert.equal(prohibitedRes.json.code, 'PROHIBITED_ITEM');

  // 5. Outlier pricing detection (₹1,200 lamp at ₹1,00,000/day triggers UNDER_REVIEW)
  const outlierRes = await lenderClient('POST', '/listings', {
    title: 'Desk Study Lamp',
    description: 'Warm LED desk study lamp ideal for evening exam preparation.',
    category: homeCat._id,
    condition: 'GOOD',
    estimatedReplacementValue: 1200,
    pricing: { isFree: false, daily: 100000 },
    securityDeposit: 200,
    minDurationHours: 12,
    maxDurationDays: 10,
    pickupLocation: { city: 'Bhopal', area: 'Arera Colony', exactAddress: 'Secret House 12' },
  });
  assert.equal(outlierRes.status, 201);
  assert.equal(outlierRes.json.data.listing.status, 'UNDER_REVIEW');

  // 6. Publish a valid listing with private exactAddress
  const createRes = await lenderClient('POST', '/listings', {
    title: 'Sony Alpha Camera Kit',
    description: 'Mirrorless camera with kit lens, tripod, and carry bag for Bhopal shoots.',
    category: cameraCat._id,
    condition: 'LIKE_NEW',
    brand: 'Sony',
    modelName: 'a6400',
    estimatedReplacementValue: 8000, // Keep below high-value threshold for MVP booking test
    pricing: { isFree: false, hourly: 120, daily: 500, weekly: 2800 },
    securityDeposit: 1500,
    minDurationHours: 4,
    maxDurationDays: 14,
    pickupLocation: {
      city: 'Bhopal',
      area: 'Arera Colony',
      exactAddress: 'E-4/99 Private Lane, Arera Colony, Bhopal',
      lat: 23.2165,
      lng: 77.4342,
    },
    accessoriesIncluded: ['Battery', 'Charger', 'Bag'],
  });
  assert.equal(createRes.status, 201);
  const listingId = createRes.json.data.listing._id;
  assert.equal(createRes.json.data.listing.status, 'PUBLISHED');
  assert.equal(createRes.json.data.listing.pickupLocation.exactAddress, undefined);

  // Public GET /listings/:id as borrower must NOT expose exactAddress
  const publicView = await borrowerClient('GET', `/listings/${listingId}`);
  assert.equal(publicView.status, 200);
  assert.equal(publicView.json.data.listing.pickupLocation.exactAddress, undefined);

  // Search discovery
  const searchRes = await borrowerClient('GET', '/listings?q=Sony&city=Bhopal');
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.json.data.items.length, 1);

  // 7. Unverified borrower cannot book; self-booking forbidden
  const start = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  const end = new Date(Date.now() + 72 * 3600 * 1000).toISOString(); // 48 hours -> 2 days

  const unverifiedBooking = await borrowerClient('POST', '/bookings', {
    listingId,
    start,
    end,
  });
  assert.equal(unverifiedBooking.status, 403);

  const selfBooking = await lenderClient('POST', '/bookings', {
    listingId,
    start,
    end,
  });
  assert.equal(selfBooking.status, 400);
  assert.equal(selfBooking.json.code, 'SELF_BOOKING_FORBIDDEN');

  // Verify borrower email
  await borrowerClient('POST', '/auth/verify-email', { token: borrowerVerifyToken });

  // 8. Borrower creates booking request
  const booking1Res = await borrowerClient('POST', '/bookings', {
    listingId,
    start,
    end,
    borrowerNote: 'Need for weekend architecture project',
  });
  assert.equal(booking1Res.status, 201);
  const booking1Id = booking1Res.json.data.booking._id;
  assert.equal(booking1Res.json.data.booking.amounts.rentalCharge, 1000); // 2 days * 500
  assert.equal(booking1Res.json.data.booking.amounts.depositAmount, 1500);

  // Pending request must NOT block second borrower from requesting overlapping dates
  const overlapStart = new Date(Date.now() + 36 * 3600 * 1000).toISOString();
  const overlapEnd = new Date(Date.now() + 84 * 3600 * 1000).toISOString();
  const booking2Res = await secondBorrowerClient('POST', '/bookings', {
    listingId,
    start: overlapStart,
    end: overlapEnd,
  });
  assert.equal(booking2Res.status, 201);
  const booking2Id = booking2Res.json.data.booking._id;

  // Before confirmation, borrower must NOT see exactAddress on booking
  const preConfirmDetail = await borrowerClient('GET', `/bookings/${booking1Id}`);
  assert.equal(preConfirmDetail.status, 200);
  assert.equal(preConfirmDetail.json.data.booking.listing.pickupLocation.exactAddress, undefined);

  // 9. Lender approves booking 1 -> reserves dates atomically
  const approve1 = await lenderClient('PATCH', `/bookings/${booking1Id}/approve`);
  assert.equal(approve1.status, 200);
  assert.equal(approve1.json.data.booking.status, 'CONFIRMED');

  // Approving overlapping booking 2 MUST fail with 409 CONFLICT
  const approve2 = await lenderClient('PATCH', `/bookings/${booking2Id}/approve`);
  assert.equal(approve2.status, 409);

  // After confirmation, borrower CAN see exactAddress
  const postConfirmDetail = await borrowerClient('GET', `/bookings/${booking1Id}`);
  assert.equal(
    postConfirmDetail.json.data.booking.listing.pickupLocation.exactAddress,
    'E-4/99 Private Lane, Arera Colony, Bhopal'
  );

  // 10. Listing price change must NOT affect existing booking snapshot
  const updatePriceRes = await lenderClient('PATCH', `/listings/${listingId}`, {
    pricing: { isFree: false, hourly: 200, daily: 1200, weekly: 6000 },
  });
  assert.equal(updatePriceRes.status, 200);
  const afterPriceEdit = await borrowerClient('GET', `/bookings/${booking1Id}`);
  assert.equal(afterPriceEdit.json.data.booking.amounts.rentalCharge, 1000);

  // Cross-user unauthorized access blocked
  const snoopRes = await secondBorrowerClient('GET', `/bookings/${booking1Id}`);
  assert.equal(snoopRes.status, 403);

  // 11. Pickup handover by both parties -> ACTIVE
  const p1 = await lenderClient('PATCH', `/bookings/${booking1Id}/pickup`, {
    condition: 'LIKE_NEW',
    existingDamageNotes: 'Clean lens, all accessories included',
  });
  assert.equal(p1.status, 200);
  assert.equal(p1.json.data.booking.status, 'CONFIRMED');

  const p2 = await borrowerClient('PATCH', `/bookings/${booking1Id}/pickup`, {
    condition: 'LIKE_NEW',
    existingDamageNotes: 'Verified working at pickup',
  });
  assert.equal(p2.status, 200);
  assert.equal(p2.json.data.booking.status, 'ACTIVE');

  // 12. Extension request & approval
  const extEnd = new Date(Date.now() + 96 * 3600 * 1000).toISOString(); // +24h
  const extReq = await borrowerClient('POST', `/bookings/${booking1Id}/extension`, {
    requestedNewEnd: extEnd,
    reason: 'One extra day needed',
  });
  assert.equal(extReq.status, 201);
  const extId = extReq.json.data.booking.extensionRequests[0]._id;

  const extApprove = await lenderClient(
    'PATCH',
    `/bookings/${booking1Id}/extension/${extId}`,
    { action: 'APPROVE' }
  );
  assert.equal(extApprove.status, 200);
  assert.equal(extApprove.json.data.booking.amounts.extensionCharges, 1200); // uses updated daily rate 1200 for extension

  // 13. Cannot review before completion
  const earlyReview = await borrowerClient('POST', '/reviews', {
    bookingId: booking1Id,
    rating: 5,
    comment: 'Too early',
  });
  assert.equal(earlyReview.status, 400);

  // 14. Return handover -> COMPLETED
  const r1 = await borrowerClient('PATCH', `/bookings/${booking1Id}/return`, {
    condition: 'LIKE_NEW',
    existingDamageNotes: 'Returned clean',
  });
  assert.equal(r1.status, 200);
  assert.equal(r1.json.data.booking.status, 'RETURN_PENDING');

  const r2 = await lenderClient('PATCH', `/bookings/${booking1Id}/return`, {
    condition: 'LIKE_NEW',
    existingDamageNotes: 'Checked all items, good condition',
  });
  assert.equal(r2.status, 200);
  assert.equal(r2.json.data.booking.status, 'COMPLETED');

  // 15. Reviews after completion (1 per participant, no duplicates, no outsiders)
  const rev1 = await borrowerClient('POST', '/reviews', {
    bookingId: booking1Id,
    rating: 5,
    comment: 'Smooth pickup in Arera Colony and great camera!',
  });
  assert.equal(rev1.status, 201);

  const dupRev = await borrowerClient('POST', '/reviews', {
    bookingId: booking1Id,
    rating: 4,
    comment: 'Duplicate attempt',
  });
  assert.equal(dupRev.status, 409);

  const outsiderRev = await secondBorrowerClient('POST', '/reviews', {
    bookingId: booking1Id,
    rating: 1,
    comment: 'Not my booking',
  });
  assert.equal(outsiderRev.status, 403);

  // 16. Admin authorization check & admin operations
  const nonAdminCheck = await borrowerClient('GET', '/admin/overview');
  assert.equal(nonAdminCheck.status, 403);

  await adminClient('POST', '/auth/register', {
    fullName: 'Saajha Admin',
    email: 'admin.test@saajha.in',
    password: 'Password123',
    city: 'Bhopal',
    termsAccepted: true,
  });
  await User.updateOne({ email: 'admin.test@saajha.in' }, { $set: { role: 'ADMIN' } });
  const adminOverview = await adminClient('GET', '/admin/overview');
  assert.equal(adminOverview.status, 200);
  assert.ok(adminOverview.json.data.bookings.completed >= 1);

  // 17. Reminder job tick expires stale pending booking2
  await Booking.updateOne(
    { _id: booking2Id },
    { $set: { expiresAt: new Date(Date.now() - 60 * 1000) } }
  );
  await processBookingRemindersTick();
  const expiredB2 = await Booking.findById(booking2Id);
  assert.equal(expiredB2.status, 'EXPIRED');
  const notifCount = await Notification.countDocuments({ user: regLender.json.data.user.id });
  assert.ok(notifCount >= 1);
});
