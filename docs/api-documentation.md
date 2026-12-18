# Saajha REST API Documentation

Base URL: `/api/v1`

## Health
- `GET /health`

## Auth (`/auth`)
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/verify-email`
- `POST /auth/resend-verification`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /auth/me`

## Users (`/users`)
- `GET /users/me`
- `PATCH /users/me`
- `GET /users/me/saved`
- `POST /users/me/saved/:listingId`
- `GET /users/:id`
- `GET /users/:id/reviews`

## Verification (`/verification`)
- `GET /verification/me`
- `POST /verification/phone/request-otp`
- `POST /verification/phone/verify-otp`
- `POST /verification/submit`

## Categories & Pricing
- `GET /categories`
- `GET /categories/:id`
- `POST /pricing/suggest`
- `POST /pricing/quote`

## Listings & Availability
- `GET /listings` (search, filters, geo radius, sorting, pagination)
- `GET /listings/my-listings`
- `GET /listings/:id`
- `POST /listings`
- `PATCH /listings/:id`
- `PATCH /listings/:id/status`
- `DELETE /listings/:id`
- `GET /availability/listing/:listingId`
- `POST /availability/listing/:listingId/block`
- `DELETE /availability/block/:blockId`

## Bookings (`/bookings`)
- `POST /bookings`
- `GET /bookings/my-bookings`
- `GET /bookings/incoming`
- `GET /bookings/:id`
- `GET /bookings/:id/agreement`
- `PATCH /bookings/:id/approve`
- `PATCH /bookings/:id/reject`
- `PATCH /bookings/:id/cancel`
- `PATCH /bookings/:id/pickup`
- `PATCH /bookings/:id/return`
- `PATCH /bookings/:id/complete`
- `PATCH /bookings/:id/deposit`
- `PATCH /bookings/:id/agreement/accept`
- `POST /bookings/:id/extension`
- `PATCH /bookings/:id/extension/:extId`

## Messaging, Notifications, Reviews, Support, Disputes, Admin
- `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- `GET /reviews/me`, `GET /reviews/booking/:bookingId`, `POST /reviews`, `POST /reviews/:id/report`
- `GET /messaging/conversations`, `GET /messaging/booking/:bookingId`, `GET /messaging/conversations/:id/messages`, `POST /messaging/conversations/:id/messages`, `POST /messaging/conversations/:id/block`
- `POST /support`, `GET /support/my-tickets`, `GET /support/:id`, `POST /support/:id/reply`
- `POST /disputes`, `GET /disputes/my-disputes`, `GET /disputes/:id`, `POST /disputes/:id/statement`, `POST /disputes/report-user`
- `GET /admin/overview`, `/admin/users`, `/admin/listings`, `/admin/bookings`, `/admin/verifications`, `/admin/disputes`, `/admin/tickets`, `/admin/reports`, `/admin/categories`, `/admin/settings`, `/admin/audit-logs`

