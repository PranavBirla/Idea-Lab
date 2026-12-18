# Database Schema Overview (MongoDB + Mongoose)

All timestamps are stored in UTC and formatted in `Asia/Kolkata` (IST) on presentation.

## Collections
1. **User**: `fullName`, `username`, `email`, `passwordHash`, `phone`, `profile` (`avatarUrl`, `bio`, `city`, `area`), `location` (2dsphere), `role` (`USER | ADMIN | SUPPORT_AGENT | MODERATOR`), `accountStatus`, `verification` (`emailVerified`, `phoneVerified`, `identityStatus`, `collegeIdStatus`, `addressStatus`, `highValueStatus`), `tokenVersion`, `savedListings`, `stats`.
2. **VerificationRecord**: `user`, `type`, `provider`, `status`, `reference`, `documentUrls`, `metadata`, `reviewer`, `reviewNote`.
3. **Category**: `name`, `slug`, `subcategories`, `pricingConfig` (`minDailyPrice`, `maxDailyPrice`, `suggestedDailyRatePercent`, `defaultDepositPercent`, `maxDepositAmount`, `minDurationHours`, `maxDurationDays`, `outlierMultiplier`), `restrictions`, `active`.
4. **Listing**: `owner`, `title`, `description`, `category`, `subcategory`, `images`, `condition`, `brand`, `modelName`, `estimatedReplacementValue`, `pricing`, `securityDeposit`, `minDurationHours`, `maxDurationDays`, `pickupLocation` (private `exactAddress` + `exactCoordinates`, public `approximateLocation` 2dsphere), `status`, `moderationFlag`.
5. **Booking**: `bookingCode`, `listing`, `lender`, `borrower`, `requestedStart`, `requestedEnd`, `returnDeadline`, `expiresAt`, `pricingSnapshot` (immutable), `amounts`, `depositStatus`, `agreement` (`version`, `hash`, `borrowerAcceptedAt`, `lenderAcceptedAt`), `pickupEvidence`, `returnEvidence`, `extensionRequests`, `overdueStatus`, `status`, `statusHistory`.
6. **AvailabilityBlock**: `listing`, `start`, `end`, `type` (`BOOKING | MANUAL_BLOCK`), `source`, `booking`, `createdBy`.
7. **Review**: `booking`, `listing`, `reviewer`, `reviewee`, `reviewerRole`, `rating`, `comment`, `moderationStatus` (unique index on `booking + reviewer`).
8. **Notification**: `user`, `type`, `title`, `message`, `relatedEntity`, `dedupKey` (unique sparse), `emailDelivery`, `isRead`.
9. **Conversation & Message**: `booking`, `participants`, `lastMessageAt`, `content`, `attachments`, `readBy`.
10. **SupportTicket & Dispute & UserReport**: Dedicated operations collections with staff assignment, evidence, and resolution records.
11. **Payment**: Provider-confirmed transaction records only (`RENTAL`, `DEPOSIT`, `REFUND`, `EXTENSION`).
12. **AuditLog & PlatformSetting**: Immutable administrative audit trail and configurable verification/expiry thresholds.

