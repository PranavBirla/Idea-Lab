import { CURRENCY, LISTING_STATUSES } from '../../config/constants.js';
import { Category } from '../../models/Category.js';
import { Listing } from '../../models/Listing.js';
import { PlatformSetting } from '../../models/PlatformSetting.js';
import { AppError, notFoundError } from '../../utils/AppError.js';
import { diffHours, parseUtcDate } from '../../utils/date.js';

const CONDITION_MULTIPLIER = {
  NEW: 1.15,
  LIKE_NEW: 1.05,
  GOOD: 1.0,
  FAIR: 0.85,
  USED: 0.7,
};

export function suggestPricingForCategory({
  category,
  condition = 'GOOD',
  estimatedReplacementValue,
}) {
  const cfg = category?.pricingConfig || {};
  const value = Number(estimatedReplacementValue) || 1000;
  const mult = CONDITION_MULTIPLIER[condition] ?? 1.0;

  const baseDailyPercent = (cfg.suggestedDailyRatePercent ?? 2.5) / 100;
  let suggestedDaily = Math.round(value * baseDailyPercent * mult);
  suggestedDaily = Math.max(cfg.minDailyPrice ?? 20, suggestedDaily);
  suggestedDaily = Math.min(cfg.maxDailyPrice ?? 25000, suggestedDaily);

  const suggestedHourly = Math.max(10, Math.round(suggestedDaily * 0.2));
  const suggestedWeekly = Math.round(suggestedDaily * 5.5);
  const suggestedMonthly = Math.round(suggestedDaily * 18);

  const depositPercent = (cfg.defaultDepositPercent ?? 25) / 100;
  const suggestedDeposit = Math.min(
    cfg.maxDepositAmount ?? 100000,
    Math.round(value * depositPercent)
  );

  return {
    currency: CURRENCY,
    suggestedPricing: {
      hourly: suggestedHourly,
      daily: suggestedDaily,
      weekly: suggestedWeekly,
      monthly: suggestedMonthly,
    },
    suggestedDeposit,
    limits: {
      minDailyPrice: cfg.minDailyPrice ?? 20,
      maxDailyPrice: cfg.maxDailyPrice ?? 25000,
      maxDepositAmount: cfg.maxDepositAmount ?? 100000,
      minDurationHours: cfg.minDurationHours ?? 4,
      maxDurationDays: cfg.maxDurationDays ?? 60,
    },
  };
}

/**
 * Validates listing pricing against category limits, deposit caps, duration bounds,
 * and outlier detection rules. Returns { requiresModeration, moderationReason }.
 */
export function validateListingPricingAndDetectOutliers({
  category,
  estimatedReplacementValue,
  pricing,
  securityDeposit,
  minDurationHours,
  maxDurationDays,
}) {
  const cfg = category?.pricingConfig || {};
  const minDaily = cfg.minDailyPrice ?? 0;
  const maxDaily = cfg.maxDailyPrice ?? 25000;
  const maxDeposit = cfg.maxDepositAmount ?? 100000;
  const minDur = cfg.minDurationHours ?? 1;
  const maxDur = cfg.maxDurationDays ?? 180;
  const outlierMultiplier = cfg.outlierMultiplier ?? 0.5;

  if (minDurationHours < minDur) {
    throw new AppError(
      `Minimum rental duration for ${category.name} is at least ${minDur} hours.`,
      400,
      'DURATION_OUT_OF_RANGE'
    );
  }
  if (maxDurationDays > maxDur) {
    throw new AppError(
      `Maximum rental duration for ${category.name} cannot exceed ${maxDur} days.`,
      400,
      'DURATION_OUT_OF_RANGE'
    );
  }
  if (minDurationHours > maxDurationDays * 24) {
    throw new AppError(
      'Minimum rental duration cannot exceed maximum rental duration.',
      400,
      'INVALID_DURATION_BOUNDS'
    );
  }

  if (securityDeposit > maxDeposit) {
    throw new AppError(
      `Security deposit cannot exceed ₹${maxDeposit.toLocaleString('en-IN')} for ${category.name}.`,
      400,
      'DEPOSIT_EXCEEDS_LIMIT'
    );
  }

  if (securityDeposit > estimatedReplacementValue * 1.5) {
    throw new AppError(
      'Security deposit cannot exceed 150% of the estimated replacement value.',
      400,
      'DEPOSIT_EXCEEDS_VALUE'
    );
  }

  if (pricing.isFree) {
    return { requiresModeration: false, moderationReason: '' };
  }

  const hasAnyPrice = [pricing.hourly, pricing.daily, pricing.weekly, pricing.monthly].some(
    (v) => typeof v === 'number' && v > 0
  );
  if (!hasAnyPrice) {
    throw new AppError(
      'Specify at least one rental rate (hourly, daily, weekly, or monthly) or mark as Free.',
      400,
      'PRICING_REQUIRED'
    );
  }

  if (typeof pricing.daily === 'number') {
    if (pricing.daily < minDaily) {
      throw new AppError(
        `Daily rental rate for ${category.name} must be at least ₹${minDaily}.`,
        400,
        'PRICE_BELOW_MIN'
      );
    }
    if (pricing.daily > maxDaily) {
      // Outlier extreme pricing triggers manual review or rejection
      return {
        requiresModeration: true,
        moderationReason: `Daily price ₹${pricing.daily} exceeds category limit of ₹${maxDaily}. Flagged for manual review.`,
      };
    }
  }

  // Outlier detection: e.g. ₹1,200 lamp listed at ₹1,00,000/day or > outlierMultiplier * replacement value
  const effectiveDaily =
    pricing.daily ??
    (pricing.hourly ? pricing.hourly * 8 : null) ??
    (pricing.weekly ? pricing.weekly / 7 : null) ??
    (pricing.monthly ? pricing.monthly / 30 : 0);

  if (
    estimatedReplacementValue > 0 &&
    effectiveDaily > estimatedReplacementValue * outlierMultiplier
  ) {
    return {
      requiresModeration: true,
      moderationReason: `Outlier pricing detected: daily rate (₹${Math.round(
        effectiveDaily
      )}) is unusually high relative to estimated replacement value (₹${estimatedReplacementValue}).`,
    };
  }

  return { requiresModeration: false, moderationReason: '' };
}

/**
 * Calculates rental quote & immutable pricing snapshot for a listing + UTC window.
 */
export async function calculateRentalQuote({ listing, startUtc, endUtc }) {
  const durationHours = diffHours(startUtc, endUtc);
  if (durationHours <= 0) {
    throw new AppError('Return date/time must be after pickup date/time.', 400, 'INVALID_DATES');
  }

  if (durationHours < (listing.minDurationHours || 1)) {
    throw new AppError(
      `Minimum rental duration for this item is ${listing.minDurationHours} hours.`,
      400,
      'MIN_DURATION_NOT_MET'
    );
  }

  const maxHours = (listing.maxDurationDays || 30) * 24;
  if (durationHours > maxHours) {
    throw new AppError(
      `Maximum rental duration for this item is ${listing.maxDurationDays} days.`,
      400,
      'MAX_DURATION_EXCEEDED'
    );
  }

  const settings = await PlatformSetting.findOne({ key: 'global' });
  const platformFeePercent = settings?.platformFeePercent ?? 0;

  const pricing = listing.pricing || {};
  const depositAmount = pricing.isFree ? 0 : Math.max(0, Number(listing.securityDeposit || 0));

  let pricingTierUsed = 'FREE';
  let unitRate = 0;
  let billableUnits = 1;
  let rentalCharge = 0;

  if (!pricing.isFree) {
    const days = durationHours / 24;

    if (durationHours < 24 && pricing.hourly) {
      pricingTierUsed = 'HOURLY';
      unitRate = pricing.hourly;
      billableUnits = Math.ceil(durationHours);
      const hourlyTotal = billableUnits * unitRate;
      if (pricing.daily && hourlyTotal > pricing.daily) {
        pricingTierUsed = 'DAILY';
        unitRate = pricing.daily;
        billableUnits = 1;
        rentalCharge = pricing.daily;
      } else {
        rentalCharge = hourlyTotal;
      }
    } else if (days >= 28 && pricing.monthly) {
      pricingTierUsed = 'MONTHLY';
      unitRate = pricing.monthly;
      const wholeMonths = Math.floor(days / 30) || 1;
      const extraDays = Math.max(0, Math.ceil(days - wholeMonths * 30));
      const dailyFallback = pricing.daily || Math.round(pricing.monthly / 30);
      billableUnits = wholeMonths;
      rentalCharge = wholeMonths * pricing.monthly + extraDays * dailyFallback;
    } else if (days >= 7 && pricing.weekly) {
      pricingTierUsed = 'WEEKLY';
      unitRate = pricing.weekly;
      const wholeWeeks = Math.floor(days / 7);
      const extraDays = Math.ceil(days - wholeWeeks * 7);
      const dailyFallback = pricing.daily || Math.round(pricing.weekly / 7);
      billableUnits = wholeWeeks;
      rentalCharge = wholeWeeks * pricing.weekly + extraDays * dailyFallback;
    } else if (pricing.daily) {
      pricingTierUsed = 'DAILY';
      unitRate = pricing.daily;
      billableUnits = Math.max(1, Math.ceil(days));
      rentalCharge = billableUnits * pricing.daily;
    } else if (pricing.hourly) {
      pricingTierUsed = 'HOURLY';
      unitRate = pricing.hourly;
      billableUnits = Math.ceil(durationHours);
      rentalCharge = billableUnits * pricing.hourly;
    } else if (pricing.weekly) {
      pricingTierUsed = 'WEEKLY';
      unitRate = pricing.weekly;
      billableUnits = Math.max(1, Math.ceil(days / 7));
      rentalCharge = billableUnits * pricing.weekly;
    } else if (pricing.monthly) {
      pricingTierUsed = 'MONTHLY';
      unitRate = pricing.monthly;
      billableUnits = Math.max(1, Math.ceil(days / 30));
      rentalCharge = billableUnits * pricing.monthly;
    }
  }

  rentalCharge = Math.round(rentalCharge);
  const platformFee = Math.round((rentalCharge * platformFeePercent) / 100);
  const discountAmount = 0;
  const totalIndicativeAmount = rentalCharge + depositAmount + platformFee - discountAmount;

  const dailyRateApprox =
    pricing.daily ||
    (pricing.hourly ? pricing.hourly * 8 : 0) ||
    (pricing.weekly ? Math.round(pricing.weekly / 7) : 0);
  const lateFeePerHour = pricing.isFree ? 0 : Math.max(15, Math.round(dailyRateApprox * 0.15));

  return {
    currency: CURRENCY,
    listingTitle: listing.title,
    estimatedReplacementValue: listing.estimatedReplacementValue,
    pricingTierUsed,
    unitRate,
    durationHours: Number(durationHours.toFixed(2)),
    billableUnits,
    rentalCharge,
    depositAmount,
    platformFee,
    discountAmount,
    totalIndicativeAmount,
    lateFeePerHour,
    cancellationPolicy:
      'Free cancellation before confirmed pickup. Late returns may incur agreed late fees after review.',
  };
}

export async function getQuoteForRequest({ listingId, start, end }) {
  const listing = await Listing.findById(listingId);
  if (!listing) throw notFoundError('Listing not found');
  if (listing.status !== LISTING_STATUSES.PUBLISHED) {
    throw new AppError('Listing is not currently available for quotes.', 400, 'LISTING_UNAVAILABLE');
  }
  const startUtc = parseUtcDate(start, 'start');
  const endUtc = parseUtcDate(end, 'end');
  return calculateRentalQuote({ listing, startUtc, endUtc });
}

export async function getSuggestedPricing({ categoryId, condition, estimatedReplacementValue }) {
  const category = await Category.findById(categoryId);
  if (!category) throw notFoundError('Category not found');
  return suggestPricingForCategory({ category, condition, estimatedReplacementValue });
}

