import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { LISTING_STATUSES, ROLES, VERIFICATION_STATUSES } from '../config/constants.js';
import { Category } from '../models/Category.js';
import { Listing } from '../models/Listing.js';
import { User } from '../models/User.js';
import { anonymizeCoordinates } from '../utils/geo.js';
import { ensureInitialCategoriesAndSettings } from './seedCategories.js';

async function runSeed() {
  await connectDB();
  await ensureInitialCategoriesAndSettings();

  const adminEmail = env.adminEmail || 'admin@saajha.in';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const hash = await bcrypt.hash('Admin@Saajha2026', 12);
    admin = await User.create({
      fullName: 'Saajha Platform Admin',
      username: 'saajha_admin',
      email: adminEmail,
      passwordHash: hash,
      phone: '9826000001',
      profile: {
        city: 'Bhopal',
        area: 'Arera Colony',
        bio: 'Community safety and operations administrator for Bhopal.',
      },
      role: ROLES.ADMIN,
      verification: {
        emailVerified: true,
        emailVerifiedAt: new Date(),
        phoneVerified: true,
        phoneVerifiedAt: new Date(),
        identityStatus: VERIFICATION_STATUSES.APPROVED,
      },
      termsAcceptedAt: new Date(),
    });
    console.info(`Seeded admin account: ${adminEmail} / Admin@Saajha2026`);
  }

  // Seed a community lender & borrower with Bhopal listings if no listings exist
  const listingCount = await Listing.countDocuments({});
  if (listingCount === 0) {
    const memberHash = await bcrypt.hash('Bhopal@2026', 12);
    const aarav =
      (await User.findOne({ email: 'aarav.bhopal@example.com' })) ||
      (await User.create({
        fullName: 'Aarav Sharma',
        username: 'aarav_arera',
        email: 'aarav.bhopal@example.com',
        passwordHash: memberHash,
        phone: '9826011122',
        profile: {
          city: 'Bhopal',
          area: 'Arera Colony E-4',
          bio: 'Photographer & weekend trekker near Bittan Market. Happy to lend gear to verified neighbors.',
        },
        verification: {
          emailVerified: true,
          emailVerifiedAt: new Date(),
          phoneVerified: true,
          phoneVerifiedAt: new Date(),
          collegeIdStatus: VERIFICATION_STATUSES.APPROVED,
        },
        stats: { ratingAvg: 4.9, ratingCount: 14, completedRentalsAsLender: 16 },
        termsAcceptedAt: new Date(),
      }));

    const priya =
      (await User.findOne({ email: 'priya.kolar@example.com' })) ||
      (await User.create({
        fullName: 'Priya Verma',
        username: 'priya_kolar',
        email: 'priya.kolar@example.com',
        passwordHash: memberHash,
        phone: '9826033344',
        profile: {
          city: 'Bhopal',
          area: 'Kolar Road',
          bio: 'Architect & DIY enthusiast sharing tools, books, and camping essentials.',
        },
        verification: {
          emailVerified: true,
          emailVerifiedAt: new Date(),
          phoneVerified: true,
          phoneVerifiedAt: new Date(),
          identityStatus: VERIFICATION_STATUSES.APPROVED,
        },
        stats: { ratingAvg: 4.8, ratingCount: 9, completedRentalsAsLender: 10 },
        termsAcceptedAt: new Date(),
      }));

    const categories = await Category.find({});
    const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

    const sampleListings = [
      {
        owner: aarav._id,
        title: 'Sony Alpha a6400 Mirrorless Camera + 16-50mm Kit Lens',
        description:
          'Well-maintained Sony a6400 ideal for college events, short films, and weekend trips around Upper Lake and Kerwa. Includes two batteries, charger, 64GB SD card, and padded carry bag.',
        category: catBySlug['cameras-and-photography'],
        subcategory: 'DSLR & Mirrorless',
        condition: 'LIKE_NEW',
        brand: 'Sony',
        modelName: 'Alpha a6400',
        estimatedReplacementValue: 72000,
        pricing: { isFree: false, hourly: 180, daily: 850, weekly: 4800, monthly: 14500 },
        securityDeposit: 5000,
        minDurationHours: 6,
        maxDurationDays: 14,
        pickupLocation: {
          city: 'Bhopal',
          area: 'Arera Colony',
          exactAddress: 'E-4/112, Near Bittan Market, Arera Colony, Bhopal',
          exactCoordinates: { type: 'Point', coordinates: [77.4342, 23.2165] },
          approximateLocation: {
            type: 'Point',
            coordinates: anonymizeCoordinates(77.4342, 23.2165),
          },
        },
        accessoriesIncluded: ['2x NP-FW50 Batteries', '64GB UHS-I SD Card', 'Carry Bag', 'USB Charger'],
        images: [
          {
            url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
            caption: 'Sony Mirrorless Camera',
          },
        ],
        status: LISTING_STATUSES.PUBLISHED,
      },
      {
        owner: priya._id,
        title: 'Bosch GSB 500W Cordless Impact Drill & Masonry Bit Kit',
        description:
          'Compact Bosch hammer drill suitable for home shelving, curtain rods, and woodworking projects. Comes with 12 masonry/wood bits and spirit level.',
        category: catBySlug['tools-and-equipment'],
        subcategory: 'Power Tools',
        condition: 'GOOD',
        brand: 'Bosch',
        modelName: 'GSB 500 RE',
        estimatedReplacementValue: 4800,
        pricing: { isFree: false, hourly: 45, daily: 180, weekly: 900, monthly: null },
        securityDeposit: 800,
        minDurationHours: 4,
        maxDurationDays: 10,
        pickupLocation: {
          city: 'Bhopal',
          area: 'Kolar Road',
          exactAddress: 'B-24, CI Homes, Kolar Road, Bhopal',
          exactCoordinates: { type: 'Point', coordinates: [77.419, 23.1872] },
          approximateLocation: {
            type: 'Point',
            coordinates: anonymizeCoordinates(77.419, 23.1872),
          },
        },
        accessoriesIncluded: ['12 Drill Bits', 'Chuck Key', 'Carrying Case'],
        images: [
          {
            url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80',
            caption: 'Bosch Drill Kit',
          },
        ],
        status: LISTING_STATUSES.PUBLISHED,
      },
      {
        owner: aarav._id,
        title: 'Quechua Arpenaz 3-Person Camping Tent + 2 Sleeping Mats',
        description:
          'Waterproof 3-person dome tent great for Pachmarhi, Ratapani, or Kerwa camping weekends. Easy 10-minute pole setup. Clean and aired after every trip.',
        category: catBySlug['outdoor-and-travel'],
        subcategory: 'Camping & Tents',
        condition: 'LIKE_NEW',
        brand: 'Quechua',
        modelName: 'MH100 3P',
        estimatedReplacementValue: 6500,
        pricing: { isFree: false, hourly: null, daily: 240, weekly: 1200, monthly: null },
        securityDeposit: 1200,
        minDurationHours: 12,
        maxDurationDays: 15,
        pickupLocation: {
          city: 'Bhopal',
          area: 'MP Nagar',
          exactAddress: 'Zone 2, Near DB Mall, MP Nagar, Bhopal',
          exactCoordinates: { type: 'Point', coordinates: [77.4348, 23.2333] },
          approximateLocation: {
            type: 'Point',
            coordinates: anonymizeCoordinates(77.4348, 23.2333),
          },
        },
        accessoriesIncluded: ['Pegs & Guy Ropes', '2 Foam Mats', 'Tent Bag'],
        images: [
          {
            url: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=80',
            caption: '3-Person Camping Tent',
          },
        ],
        status: LISTING_STATUSES.PUBLISHED,
      },
      {
        owner: priya._id,
        title: 'Yamaha F310 Acoustic Guitar with Padded Gig Bag & Tuner',
        description:
          'Warm-toned dreadnought acoustic guitar for practice, hostel jam sessions, or open-mic events in Bhopal. Fresh DAddario strings installed.',
        category: catBySlug['musical-instruments'],
        subcategory: 'Guitars',
        condition: 'GOOD',
        brand: 'Yamaha',
        modelName: 'F310',
        estimatedReplacementValue: 10500,
        pricing: { isFree: false, hourly: 50, daily: 200, weekly: 1050, monthly: 3200 },
        securityDeposit: 1500,
        minDurationHours: 4,
        maxDurationDays: 30,
        pickupLocation: {
          city: 'Bhopal',
          area: 'Shahpura',
          exactAddress: 'Sector A, Shahpura, Bhopal',
          exactCoordinates: { type: 'Point', coordinates: [77.4281, 23.2041] },
          approximateLocation: {
            type: 'Point',
            coordinates: anonymizeCoordinates(77.4281, 23.2041),
          },
        },
        accessoriesIncluded: ['Padded Gig Bag', 'Clip-on Tuner', '3 Picks', 'Capo'],
        images: [
          {
            url: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=900&q=80',
            caption: 'Yamaha Acoustic Guitar',
          },
        ],
        status: LISTING_STATUSES.PUBLISHED,
      },
    ];

    await Listing.insertMany(sampleListings);
    console.info(`Seeded ${sampleListings.length} sample Bhopal listings.`);
  }

  await disconnectDB();
  console.info('Seed completed.');
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

