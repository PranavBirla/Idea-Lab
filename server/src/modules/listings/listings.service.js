import {
  BHOPAL_CENTER,
  BOOKING_STATUSES,
  LISTING_STATUSES,
  PROHIBITED_KEYWORDS,
  VERIFICATION_STATUSES,
} from '../../config/constants.js';
import { AvailabilityBlock } from '../../models/AvailabilityBlock.js';
import { Booking } from '../../models/Booking.js';
import { Category } from '../../models/Category.js';
import { Listing } from '../../models/Listing.js';
import { AppError, forbiddenError, notFoundError } from '../../utils/AppError.js';
import { parseUtcDate } from '../../utils/date.js';
import { anonymizeCoordinates, haversineKm } from '../../utils/geo.js';
import { escapeRegex } from '../../utils/sanitize.js';
import { validateListingPricingAndDetectOutliers } from '../pricing/pricing.service.js';

function checkProhibitedContent(text, category) {
  const haystack = text.toLowerCase();
  const extraKeywords = category?.restrictions?.prohibitedKeywords || [];
  const allKeywords = [...PROHIBITED_KEYWORDS, ...extraKeywords];

  for (const kw of allKeywords) {
    const cleanKw = String(kw).trim().toLowerCase();
    if (!cleanKw) continue;
    const pattern = new RegExp(`\\b${escapeRegex(cleanKw)}\\b`, 'i');
    if (pattern.test(haystack)) {
      return cleanKw;
    }
  }
  return null;
}

export function sanitizePublicListing(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (obj.pickupLocation) {
    delete obj.pickupLocation.exactAddress;
    delete obj.pickupLocation.exactCoordinates;
  }
  return obj;
}

export async function createListing(user, payload) {
  if (!user.verification?.emailVerified) {
    throw forbiddenError('Verify your email before creating a listing.');
  }

  const category = await Category.findById(payload.category);
  if (!category || !category.active) {
    throw notFoundError('Selected category is not available.');
  }
  if (category.restrictions?.restricted) {
    throw new AppError(
      `Category "${category.name}" is currently restricted.`,
      400,
      'RESTRICTED_CATEGORY'
    );
  }

  const combinedText = `${payload.title} ${payload.description} ${payload.brand || ''} ${payload.modelName || ''}`;
  const matchedProhibited = checkProhibitedContent(combinedText, category);
  if (matchedProhibited) {
    throw new AppError(
      `This listing appears to reference a prohibited or restricted item ("${matchedProhibited}").`,
      400,
      'PROHIBITED_ITEM'
    );
  }

  const { requiresModeration, moderationReason } =
    validateListingPricingAndDetectOutliers({
      category,
      estimatedReplacementValue: payload.estimatedReplacementValue,
      pricing: payload.pricing,
      securityDeposit: payload.securityDeposit,
      minDurationHours: payload.minDurationHours,
      maxDurationDays: payload.maxDurationDays,
    });

  const lng = payload.pickupLocation.lng ?? BHOPAL_CENTER.lng;
  const lat = payload.pickupLocation.lat ?? BHOPAL_CENTER.lat;
  const approxCoords = anonymizeCoordinates(lng, lat);

  let finalStatus = payload.status || LISTING_STATUSES.PUBLISHED;
  if (
    finalStatus === LISTING_STATUSES.PUBLISHED &&
    (requiresModeration || category.restrictions?.requireManualReview)
  ) {
    finalStatus = LISTING_STATUSES.UNDER_REVIEW;
  }

  const listing = await Listing.create({
    owner: user._id,
    title: payload.title,
    description: payload.description,
    category: category._id,
    subcategory: payload.subcategory || '',
    images: payload.images || [],
    condition: payload.condition,
    brand: payload.brand || '',
    modelName: payload.modelName || '',
    estimatedReplacementValue: payload.estimatedReplacementValue,
    pricing: payload.pricing,
    securityDeposit: payload.pricing.isFree ? 0 : payload.securityDeposit,
    minDurationHours: payload.minDurationHours,
    maxDurationDays: payload.maxDurationDays,
    pickupLocation: {
      city: payload.pickupLocation.city || 'Bhopal',
      area: payload.pickupLocation.area,
      exactAddress: payload.pickupLocation.exactAddress || '',
      exactCoordinates: { type: 'Point', coordinates: [lng, lat] },
      approximateLocation: { type: 'Point', coordinates: approxCoords },
    },
    accessoriesIncluded: payload.accessoriesIncluded || [],
    usageGuidelines: payload.usageGuidelines || '',
    status: finalStatus,
    moderationFlag: {
      flagged: requiresModeration || Boolean(category.restrictions?.requireManualReview),
      reason:
        moderationReason ||
        (category.restrictions?.requireManualReview
          ? 'Category requires initial manual review'
          : ''),
    },
  });

  return sanitizePublicListing(await listing.populate('category', 'name slug icon'));
}

export async function discoverListings(query) {
  const {
    q,
    category,
    city,
    minPrice,
    maxPrice,
    condition,
    verifiedOnly,
    lat,
    lng,
    radiusKm,
    availableFrom,
    availableTo,
    sort = 'recent',
    page = 1,
    limit = 12,
  } = query;

  const filter = { status: LISTING_STATUSES.PUBLISHED };

  if (category) {
    if (/^[0-9a-fA-F]{24}$/.test(category)) {
      filter.category = category;
    } else {
      const catDoc = await Category.findOne({ slug: String(category).toLowerCase() });
      if (catDoc) filter.category = catDoc._id;
      else return { items: [], total: 0, page: 1, limit: Number(limit) };
    }
  }

  if (city) {
    filter['pickupLocation.city'] = new RegExp(`^${escapeRegex(city)}$`, 'i');
  }

  if (condition) {
    filter.condition = condition;
  }

  if (minPrice !== undefined && minPrice !== '') {
    filter['pricing.daily'] = {
      ...(filter['pricing.daily'] || {}),
      $gte: Number(minPrice),
    };
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    filter['pricing.daily'] = {
      ...(filter['pricing.daily'] || {}),
      $lte: Number(maxPrice),
    };
  }

  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [
      { title: rx },
      { description: rx },
      { brand: rx },
      { modelName: rx },
      { subcategory: rx },
      { 'pickupLocation.area': rx },
    ];
  }

  // Filter out listings with overlapping availability blocks if date window given
  if (availableFrom && availableTo) {
    const startUtc = parseUtcDate(availableFrom, 'availableFrom');
    const endUtc = parseUtcDate(availableTo, 'availableTo');
    const busyIds = await AvailabilityBlock.distinct('listing', {
      start: { $lt: endUtc },
      end: { $gt: startUtc },
    });
    if (busyIds.length > 0) {
      filter._id = { $nin: busyIds };
    }
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(40, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const hasGeo =
    lat !== undefined &&
    lng !== undefined &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng));

  let sortSpec = { createdAt: -1 };
  if (sort === 'price_asc') sortSpec = { 'pricing.daily': 1, createdAt: -1 };
  if (sort === 'price_desc') sortSpec = { 'pricing.daily': -1, createdAt: -1 };
  if (sort === 'popular') sortSpec = { bookingsCount: -1, viewsCount: -1, createdAt: -1 };

  let items = await Listing.find(filter)
    .select('-pickupLocation.exactAddress -pickupLocation.exactCoordinates')
    .populate('category', 'name slug icon')
    .populate('owner', 'fullName username profile verification stats')
    .sort(sortSpec)
    .lean();

  if (verifiedOnly === 'true' || verifiedOnly === true) {
    items = items.filter(
      (item) =>
        item.owner?.verification?.phoneVerified ||
        item.owner?.verification?.collegeIdStatus === VERIFICATION_STATUSES.APPROVED ||
        item.owner?.verification?.identityStatus === VERIFICATION_STATUSES.APPROVED
    );
  }

  if (hasGeo) {
    const userLat = Number(lat);
    const userLng = Number(lng);
    const maxKm = radiusKm ? Number(radiusKm) : null;

    items = items
      .map((item) => {
        const coords = item.pickupLocation?.approximateLocation?.coordinates || [
          BHOPAL_CENTER.lng,
          BHOPAL_CENTER.lat,
        ];
        const dist = haversineKm(userLat, userLng, coords[1], coords[0]);
        return { ...item, distanceKm: Number(dist.toFixed(1)) };
      })
      .filter((item) => (maxKm ? item.distanceKm <= maxKm : true));

    if (sort === 'nearest') {
      items.sort((a, b) => a.distanceKm - b.distanceKm);
    }
  }

  const total = items.length;
  const paged = items.slice(skip, skip + limitNum);

  return { items: paged, total, page: pageNum, limit: limitNum };
}

export async function getListingById(listingId, viewer = null) {
  const listing = await Listing.findById(listingId)
    .select('-pickupLocation.exactAddress -pickupLocation.exactCoordinates')
    .populate('category', 'name slug icon pricingConfig')
    .populate('owner', 'fullName username profile verification stats createdAt');

  if (!listing) throw notFoundError('Listing not found');

  const isOwner = viewer && String(viewer._id) === String(listing.owner?._id);
  const isStaff =
    viewer && ['ADMIN', 'MODERATOR', 'SUPPORT_AGENT'].includes(viewer.role);

  if (
    listing.status !== LISTING_STATUSES.PUBLISHED &&
    !isOwner &&
    !isStaff
  ) {
    throw notFoundError('Listing is not available.');
  }

  if (!isOwner) {
    await Listing.updateOne({ _id: listing._id }, { $inc: { viewsCount: 1 } });
  }

  // Only return private exactAddress to owner (or staff)
  if (isOwner || isStaff) {
    const withPrivate = await Listing.findById(listingId)
      .select('+pickupLocation.exactAddress +pickupLocation.exactCoordinates')
      .populate('category', 'name slug icon pricingConfig')
      .populate('owner', 'fullName username profile verification stats createdAt');
    return withPrivate;
  }

  return sanitizePublicListing(listing);
}

export async function getMyListings(userId) {
  return Listing.find({
    owner: userId,
    status: { $ne: LISTING_STATUSES.ARCHIVED },
  })
    .select('+pickupLocation.exactAddress')
    .populate('category', 'name slug icon')
    .sort({ createdAt: -1 });
}

export async function updateListing(user, listingId, payload) {
  const listing = await Listing.findById(listingId).select(
    '+pickupLocation.exactAddress +pickupLocation.exactCoordinates'
  );
  if (!listing) throw notFoundError('Listing not found');

  if (String(listing.owner) !== String(user._id)) {
    throw forbiddenError('You can only edit your own listings.');
  }

  const categoryId = payload.category || listing.category;
  const category = await Category.findById(categoryId);
  if (!category || !category.active) {
    throw notFoundError('Selected category is not available.');
  }

  const nextTitle = payload.title ?? listing.title;
  const nextDesc = payload.description ?? listing.description;
  const nextBrand = payload.brand ?? listing.brand;
  const nextModel = payload.modelName ?? listing.modelName;
  const matchedProhibited = checkProhibitedContent(
    `${nextTitle} ${nextDesc} ${nextBrand} ${nextModel}`,
    category
  );
  if (matchedProhibited) {
    throw new AppError(
      `Listing content references prohibited item ("${matchedProhibited}").`,
      400,
      'PROHIBITED_ITEM'
    );
  }

  const nextPricing = payload.pricing
    ? { ...listing.pricing.toObject(), ...payload.pricing }
    : listing.pricing;
  const nextValue =
    payload.estimatedReplacementValue ?? listing.estimatedReplacementValue;
  const nextDeposit = payload.securityDeposit ?? listing.securityDeposit;
  const nextMinH = payload.minDurationHours ?? listing.minDurationHours;
  const nextMaxD = payload.maxDurationDays ?? listing.maxDurationDays;

  const { requiresModeration, moderationReason } =
    validateListingPricingAndDetectOutliers({
      category,
      estimatedReplacementValue: nextValue,
      pricing: nextPricing,
      securityDeposit: nextDeposit,
      minDurationHours: nextMinH,
      maxDurationDays: nextMaxD,
    });

  Object.assign(listing, {
    title: nextTitle,
    description: nextDesc,
    category: category._id,
    subcategory: payload.subcategory ?? listing.subcategory,
    images: payload.images ?? listing.images,
    condition: payload.condition ?? listing.condition,
    brand: nextBrand,
    modelName: nextModel,
    estimatedReplacementValue: nextValue,
    pricing: nextPricing,
    securityDeposit: nextPricing.isFree ? 0 : nextDeposit,
    minDurationHours: nextMinH,
    maxDurationDays: nextMaxD,
    accessoriesIncluded: payload.accessoriesIncluded ?? listing.accessoriesIncluded,
    usageGuidelines: payload.usageGuidelines ?? listing.usageGuidelines,
  });

  if (payload.pickupLocation) {
    const loc = payload.pickupLocation;
    const lng =
      loc.lng ?? listing.pickupLocation.exactCoordinates?.coordinates?.[0] ?? BHOPAL_CENTER.lng;
    const lat =
      loc.lat ?? listing.pickupLocation.exactCoordinates?.coordinates?.[1] ?? BHOPAL_CENTER.lat;
    listing.pickupLocation = {
      city: loc.city ?? listing.pickupLocation.city,
      area: loc.area ?? listing.pickupLocation.area,
      exactAddress: loc.exactAddress ?? listing.pickupLocation.exactAddress,
      exactCoordinates: { type: 'Point', coordinates: [lng, lat] },
      approximateLocation: {
        type: 'Point',
        coordinates: anonymizeCoordinates(lng, lat),
      },
    };
  }

  if (requiresModeration) {
    listing.status = LISTING_STATUSES.UNDER_REVIEW;
    listing.moderationFlag = { flagged: true, reason: moderationReason };
  }

  await listing.save();
  return sanitizePublicListing(await listing.populate('category', 'name slug icon'));
}

export async function updateListingStatus(user, listingId, status) {
  const listing = await Listing.findById(listingId);
  if (!listing) throw notFoundError('Listing not found');
  if (String(listing.owner) !== String(user._id)) {
    throw forbiddenError('You can only change the status of your own listings.');
  }

  if (listing.status === LISTING_STATUSES.REJECTED && status === LISTING_STATUSES.PUBLISHED) {
    throw forbiddenError('Rejected listings must be edited and reviewed before publishing.');
  }

  listing.status = status;
  await listing.save();
  return sanitizePublicListing(listing);
}

export async function deleteListing(user, listingId) {
  const listing = await Listing.findById(listingId);
  if (!listing) throw notFoundError('Listing not found');
  if (String(listing.owner) !== String(user._id) && user.role !== 'ADMIN') {
    throw forbiddenError('You can only delete your own listings.');
  }

  const activeBookingCount = await Booking.countDocuments({
    listing: listing._id,
    status: {
      $in: [
        BOOKING_STATUSES.APPROVED,
        BOOKING_STATUSES.CONFIRMED,
        BOOKING_STATUSES.ACTIVE,
        BOOKING_STATUSES.RETURN_PENDING,
        BOOKING_STATUSES.DISPUTED,
      ],
    },
  });

  if (activeBookingCount > 0) {
    throw new AppError(
      'Cannot delete a listing with confirmed or active rentals. Pause it instead until all rentals complete.',
      400,
      'ACTIVE_BOOKINGS_EXIST'
    );
  }

  listing.status = LISTING_STATUSES.ARCHIVED;
  await listing.save();
  return { archived: true };
}

