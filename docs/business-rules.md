# Enforced Business Rules

All 19 core business rules are enforced on the backend:
1. Users cannot borrow their own listings (`SELF_BOOKING_FORBIDDEN`).
2. Only `PUBLISHED` listings accept borrow requests.
3. Borrowers must have verified email (`EMAIL_NOT_VERIFIED`).
4. Lenders must explicitly approve requests; pending requests never block dates.
5. Approval revalidates availability on the backend (`assertListingAvailable`).
6. Confirmed bookings cannot overlap (`existingStart < requestedEnd && existingEnd > requestedStart`).
7. Completed bookings cannot be arbitrarily edited.
8. Only `COMPLETED` bookings can be reviewed; one review per participant per booking; no self-reviews.
9. Only booking participants (and authorized staff) can view booking details.
10. Only authorized `ADMIN` / `MODERATOR` staff can moderate listings.
11. Only authorized `ADMIN` / `SUPPORT_AGENT` staff can resolve disputes.
12. Listing price edits never mutate existing bookings (`pricingSnapshot` is immutable).
13. Every booking state transition is appended to `statusHistory`.
14. All pricing, duration, deposit, and extension calculations happen on the backend.
15. Electronic rental agreements store version, terms summary, acceptance timestamps, and SHA-256 hash.
16. Exact residential addresses and coordinates remain private; public discovery uses ~400m approximate coordinates.
17. Suspended accounts have sessions invalidated (`tokenVersion` increment) and cannot create listings or bookings.
18. Pending requests carry an `expiresAt` policy (`48` hours default or pickup start time) processed by the reminder scheduler.
19. Prohibited keywords and outlier pricing (e.g., ₹1,200 lamp at ₹1,00,000/day) are blocked or routed to `UNDER_REVIEW`.

