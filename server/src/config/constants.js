export const TIMEZONE = 'Asia/Kolkata';
export const CURRENCY = 'INR';
export const DEFAULT_CITY = 'Bhopal';
export const BHOPAL_CENTER = { lat: 23.2599, lng: 77.4126 };

export const ROLES = Object.freeze({
  USER: 'USER',
  ADMIN: 'ADMIN',
  SUPPORT_AGENT: 'SUPPORT_AGENT',
  MODERATOR: 'MODERATOR',
});

export const ACCOUNT_STATUSES = Object.freeze({
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DEACTIVATED: 'DEACTIVATED',
});

export const VERIFICATION_STATUSES = Object.freeze({
  NOT_SUBMITTED: 'NOT_SUBMITTED',
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  RESUBMISSION_REQUIRED: 'RESUBMISSION_REQUIRED',
});

export const VERIFICATION_TYPES = Object.freeze({
  EMAIL: 'EMAIL',
  PHONE_OTP: 'PHONE_OTP',
  IDENTITY: 'IDENTITY',
  COLLEGE_ID: 'COLLEGE_ID',
  HIGH_VALUE: 'HIGH_VALUE',
  ADDRESS: 'ADDRESS',
});

export const ITEM_CONDITIONS = Object.freeze([
  'NEW',
  'LIKE_NEW',
  'GOOD',
  'FAIR',
  'USED',
]);

export const LISTING_STATUSES = Object.freeze({
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  PAUSED: 'PAUSED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  REJECTED: 'REJECTED',
  UNAVAILABLE: 'UNAVAILABLE',
  ARCHIVED: 'ARCHIVED',
});

export const BOOKING_STATUSES = Object.freeze({
  REQUESTED: 'REQUESTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CONFIRMED: 'CONFIRMED',
  ACTIVE: 'ACTIVE',
  RETURN_PENDING: 'RETURN_PENDING',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
  DISPUTED: 'DISPUTED',
});

export const DEPOSIT_STATUSES = Object.freeze({
  NOT_REQUIRED: 'NOT_REQUIRED',
  EXPECTED: 'EXPECTED',
  RECORDED: 'RECORDED',
  REFUND_PENDING: 'REFUND_PENDING',
  REFUNDED: 'REFUNDED',
  PARTIALLY_WITHHELD: 'PARTIALLY_WITHHELD',
  UNDER_DISPUTE: 'UNDER_DISPUTE',
});

export const DISPUTE_CATEGORIES = Object.freeze([
  'DAMAGED_ITEM',
  'ITEM_NOT_RETURNED',
  'LOST_ITEM',
  'DEPOSIT_DISPUTE',
  'LATE_RETURN',
  'INCORRECT_ITEM_CONDITION',
  'FRAUD',
  'OTHER',
]);

export const DISPUTE_STATUSES = Object.freeze({
  OPEN: 'OPEN',
  EVIDENCE_COLLECTION: 'EVIDENCE_COLLECTION',
  UNDER_REVIEW: 'UNDER_REVIEW',
  RESOLVED: 'RESOLVED',
  ESCALATED: 'ESCALATED',
  CLOSED: 'CLOSED',
});

export const SUPPORT_CATEGORIES = Object.freeze([
  'BOOKING',
  'ACCOUNT',
  'VERIFICATION',
  'SAFETY',
  'TECHNICAL',
  'LISTING',
  'OTHER',
]);

export const SUPPORT_STATUSES = Object.freeze({
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  WAITING_USER: 'WAITING_USER',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
});

export const AVAILABILITY_BLOCK_TYPES = Object.freeze({
  BOOKING: 'BOOKING',
  MANUAL_BLOCK: 'MANUAL_BLOCK',
});

export const PROHIBITED_KEYWORDS = Object.freeze([
  'firearm',
  'gun',
  'pistol',
  'rifle',
  'ammunition',
  'explosive',
  'firecracker',
  'narcotic',
  'cannabis',
  'marijuana',
  'cocaine',
  'prescription drug',
  'aadhaar card',
  'passport',
  'pan card',
  'counterfeit',
  'stolen',
  'pirated',
  'wildlife',
  'ivory',
  'taser',
  'pepper spray',
  'stun gun',
]);

export const ALLOWED_IMAGE_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_DOC_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const PENDING_REQUEST_EXPIRY_HOURS = 48;
export const AGREEMENT_VERSION = '2026.1-bhopal-p2p';

