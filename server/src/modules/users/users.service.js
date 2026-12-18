import { User } from '../../models/User.js';
import { Review } from '../../models/Review.js';
import { Listing } from '../../models/Listing.js';
import { LISTING_STATUSES } from '../../config/constants.js';
import { AppError, notFoundError } from '../../utils/AppError.js';
import { anonymizeCoordinates } from '../../utils/geo.js';

export async function updateMyProfile(userId, payload) {
  const user = await User.findById(userId);
  if (!user) throw notFoundError('User not found');

  if (payload.username && payload.username.toLowerCase() !== user.username) {
    const exists = await User.exists({
      username: payload.username.toLowerCase(),
      _id: { $ne: userId },
    });
    if (exists) {
      throw new AppError('Username is already taken', 409, 'USERNAME_TAKEN');
    }
    user.username = payload.username.toLowerCase();
  }

  if (payload.fullName !== undefined) user.fullName = payload.fullName;
  if (payload.phone !== undefined && payload.phone !== user.phone) {
    user.phone = payload.phone;
    user.verification.phoneVerified = false;
    user.verification.phoneVerifiedAt = null;
  }
  if (payload.bio !== undefined) user.profile.bio = payload.bio;
  if (payload.city !== undefined) user.profile.city = payload.city;
  if (payload.area !== undefined) user.profile.area = payload.area;
  if (payload.avatarUrl !== undefined) user.profile.avatarUrl = payload.avatarUrl;
  if (payload.avatarPublicId !== undefined) {
    user.profile.avatarPublicId = payload.avatarPublicId;
  }
  if (payload.lat !== undefined && payload.lng !== undefined) {
    user.location = {
      type: 'Point',
      coordinates: anonymizeCoordinates(payload.lng, payload.lat),
    };
  }

  await user.save();
  return user.toSelf();
}

export async function getPublicProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw notFoundError('User not found');

  const listings = await Listing.find({
    owner: user._id,
    status: LISTING_STATUSES.PUBLISHED,
  })
    .select('-pickupLocation.exactAddress -pickupLocation.exactCoordinates')
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .limit(12);

  return {
    user: user.toSafePublic(),
    listings,
  };
}

export async function getUserReviews(userId, { page = 1, limit = 10 } = {}) {
  const skip = (page - 1) * limit;
  const filter = { reviewee: userId, moderationStatus: 'VISIBLE' };
  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('reviewer', 'fullName username profile.avatarUrl verification')
      .populate('listing', 'title images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);

  return { items, total, page, limit };
}

export async function toggleSavedListing(userId, listingId) {
  const listing = await Listing.findById(listingId);
  if (!listing) throw notFoundError('Listing not found');

  const user = await User.findById(userId);
  if (!user) throw notFoundError('User not found');

  const exists = user.savedListings.some((id) => String(id) === String(listingId));
  if (exists) {
    user.savedListings = user.savedListings.filter(
      (id) => String(id) !== String(listingId)
    );
  } else {
    user.savedListings.push(listing._id);
  }
  await user.save();

  return { saved: !exists, savedListings: user.savedListings };
}

export async function getSavedListings(userId) {
  const user = await User.findById(userId).populate({
    path: 'savedListings',
    select: '-pickupLocation.exactAddress -pickupLocation.exactCoordinates',
    populate: [
      { path: 'category', select: 'name slug' },
      { path: 'owner', select: 'fullName username profile verification stats' },
    ],
  });
  if (!user) throw notFoundError('User not found');
  return (user.savedListings || []).filter(Boolean);
}

