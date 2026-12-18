import mongoose from 'mongoose';
import {
  ACCOUNT_STATUSES,
  DEFAULT_CITY,
  ROLES,
  VERIFICATION_STATUSES,
} from '../config/constants.js';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 40,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    profile: {
      avatarUrl: { type: String, default: '' },
      avatarPublicId: { type: String, default: '' },
      bio: { type: String, maxlength: 500, default: '' },
      city: { type: String, trim: true, default: DEFAULT_CITY },
      area: { type: String, trim: true, default: '' },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat] approximate
        default: [77.4126, 23.2599],
      },
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.USER,
    },
    accountStatus: {
      type: String,
      enum: Object.values(ACCOUNT_STATUSES),
      default: ACCOUNT_STATUSES.ACTIVE,
    },
    suspensionReason: {
      type: String,
      default: '',
    },
    verification: {
      emailVerified: { type: Boolean, default: false },
      emailVerifiedAt: { type: Date, default: null },
      phoneVerified: { type: Boolean, default: false },
      phoneVerifiedAt: { type: Date, default: null },
      identityStatus: {
        type: String,
        enum: Object.values(VERIFICATION_STATUSES),
        default: VERIFICATION_STATUSES.NOT_SUBMITTED,
      },
      collegeIdStatus: {
        type: String,
        enum: Object.values(VERIFICATION_STATUSES),
        default: VERIFICATION_STATUSES.NOT_SUBMITTED,
      },
      addressStatus: {
        type: String,
        enum: Object.values(VERIFICATION_STATUSES),
        default: VERIFICATION_STATUSES.NOT_SUBMITTED,
      },
      highValueStatus: {
        type: String,
        enum: Object.values(VERIFICATION_STATUSES),
        default: VERIFICATION_STATUSES.NOT_SUBMITTED,
      },
    },
    emailVerificationTokenHash: { type: String, select: false, default: null },
    emailVerificationExpiresAt: { type: Date, select: false, default: null },
    passwordResetTokenHash: { type: String, select: false, default: null },
    passwordResetExpiresAt: { type: Date, select: false, default: null },
    phoneOtpHash: { type: String, select: false, default: null },
    phoneOtpExpiresAt: { type: Date, select: false, default: null },
    tokenVersion: { type: Number, default: 0, select: false },
    savedListings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Listing' }],
    termsAcceptedAt: { type: Date, required: true },
    stats: {
      ratingAvg: { type: Number, default: 0 },
      ratingCount: { type: Number, default: 0 },
      completedRentalsAsLender: { type: Number, default: 0 },
      completedRentalsAsBorrower: { type: Number, default: 0 },
    },
    lastLoginAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ 'profile.city': 1, accountStatus: 1 });
userSchema.index({ location: '2dsphere' });

userSchema.methods.toSafePublic = function toSafePublic() {
  return {
    id: this._id,
    fullName: this.fullName,
    username: this.username,
    profile: {
      avatarUrl: this.profile?.avatarUrl || '',
      bio: this.profile?.bio || '',
      city: this.profile?.city || DEFAULT_CITY,
      area: this.profile?.area || '',
    },
    verification: {
      emailVerified: Boolean(this.verification?.emailVerified),
      phoneVerified: Boolean(this.verification?.phoneVerified),
      identityStatus: this.verification?.identityStatus || VERIFICATION_STATUSES.NOT_SUBMITTED,
      collegeIdStatus: this.verification?.collegeIdStatus || VERIFICATION_STATUSES.NOT_SUBMITTED,
      addressStatus: this.verification?.addressStatus || VERIFICATION_STATUSES.NOT_SUBMITTED,
      highValueStatus: this.verification?.highValueStatus || VERIFICATION_STATUSES.NOT_SUBMITTED,
    },
    stats: this.stats,
    accountStatus: this.accountStatus,
    createdAt: this.createdAt,
  };
};

userSchema.methods.toSelf = function toSelf() {
  return {
    ...this.toSafePublic(),
    email: this.email,
    phone: this.phone,
    role: this.role,
    savedListings: this.savedListings || [],
    termsAcceptedAt: this.termsAcceptedAt,
    lastLoginAt: this.lastLoginAt,
  };
};

export const User = mongoose.model('User', userSchema);

