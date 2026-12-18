import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { formatIst } from '../../utils/date.js';
import * as bookingsService from './bookings.service.js';

export const create = asyncHandler(async (req, res) => {
  const booking = await bookingsService.createBookingRequest(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Borrow request sent to the lender',
    data: { booking },
  });
});

export const myBookings = asyncHandler(async (req, res) => {
  const items = await bookingsService.listMyBorrowingBookings(
    req.user._id,
    req.query.status || null
  );
  return sendSuccess(res, { data: { items } });
});

export const incoming = asyncHandler(async (req, res) => {
  const items = await bookingsService.listIncomingLenderBookings(
    req.user._id,
    req.query.status || null
  );
  return sendSuccess(res, { data: { items } });
});

export const getOne = asyncHandler(async (req, res) => {
  const booking = await bookingsService.getBookingDetails(req.user, req.params.id);
  return sendSuccess(res, { data: { booking } });
});

export const approve = asyncHandler(async (req, res) => {
  const booking = await bookingsService.approveBookingRequest(
    req.user,
    req.params.id,
    req.body?.lenderNote || ''
  );
  return sendSuccess(res, {
    message: 'Booking approved and dates reserved',
    data: { booking },
  });
});

export const reject = asyncHandler(async (req, res) => {
  const booking = await bookingsService.rejectBookingRequest(
    req.user,
    req.params.id,
    req.body.reason
  );
  return sendSuccess(res, {
    message: 'Booking request declined',
    data: { booking },
  });
});

export const cancel = asyncHandler(async (req, res) => {
  const booking = await bookingsService.cancelBooking(
    req.user,
    req.params.id,
    req.body.reason
  );
  return sendSuccess(res, {
    message: 'Booking cancelled',
    data: { booking },
  });
});

export const pickup = asyncHandler(async (req, res) => {
  const booking = await bookingsService.confirmPickupHandover(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    message:
      booking.status === 'ACTIVE'
        ? 'Pickup confirmed by both parties. Rental is now ACTIVE.'
        : 'Your pickup confirmation has been recorded. Waiting for the other party.',
    data: { booking },
  });
});

export const returnItem = asyncHandler(async (req, res) => {
  const booking = await bookingsService.confirmReturnHandover(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    message:
      booking.status === 'COMPLETED'
        ? 'Return confirmed by both parties. Rental completed!'
        : 'Return handover update recorded.',
    data: { booking },
  });
});

export const complete = asyncHandler(async (req, res) => {
  const booking = await bookingsService.completeBookingByLender(
    req.user,
    req.params.id
  );
  return sendSuccess(res, {
    message: 'Rental marked as completed',
    data: { booking },
  });
});

export const requestExtension = asyncHandler(async (req, res) => {
  const booking = await bookingsService.requestExtension(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Extension request sent to lender',
    data: { booking },
  });
});

export const respondExtension = asyncHandler(async (req, res) => {
  const booking = await bookingsService.respondToExtension(
    req.user,
    req.params.id,
    req.params.extId,
    req.body.action
  );
  return sendSuccess(res, {
    message: `Extension ${req.body.action.toLowerCase()}d`,
    data: { booking },
  });
});

export const updateDeposit = asyncHandler(async (req, res) => {
  const booking = await bookingsService.updateDepositRecord(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    message: 'Deposit record updated',
    data: { booking },
  });
});

export const acceptAgreement = asyncHandler(async (req, res) => {
  const booking = await bookingsService.acceptAgreement(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Agreement terms accepted',
    data: { booking },
  });
});

export const downloadAgreement = asyncHandler(async (req, res) => {
  const booking = await bookingsService.getBookingDetails(req.user, req.params.id);
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Saajha Rental Agreement - ${booking.bookingCode}</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 760px; margin: 40px auto; color: #1F2421; line-height: 1.6; padding: 0 20px; }
    h1 { font-size: 22px; border-bottom: 1px solid #ddd; padding-bottom: 10px; }
    .box { background: #FAF8F5; border: 1px solid #E4DFD7; padding: 16px; border-radius: 6px; margin: 16px 0; }
    .meta { font-size: 13px; color: #555; }
    pre { white-space: pre-wrap; font-family: inherit; margin: 0; }
  </style>
</head>
<body>
  <h1>Saajha Peer-to-Peer Rental Agreement Record</h1>
  <div class="box">
    <pre>${booking.agreement?.termsSummary || ''}</pre>
  </div>
  <div class="box">
    <strong>Acceptance Timestamps (Electronic Acknowledgement — not a statutory digital signature):</strong><br/>
    Borrower (${booking.borrower?.fullName}): ${booking.agreement?.borrowerAcceptedAt ? formatIst(booking.agreement.borrowerAcceptedAt) : 'Pending'}<br/>
    Lender (${booking.lender?.fullName}): ${booking.agreement?.lenderAcceptedAt ? formatIst(booking.agreement.lenderAcceptedAt) : 'Pending'}
  </div>
  <p class="meta">Version: ${booking.agreement?.version} | Tamper-evident SHA-256 Hash: <code>${booking.agreement?.hash}</code></p>
  <p class="meta">Note: Saajha does not hold funds in escrow. Any direct security deposit or rental exchange is recorded for mutual transparency.</p>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
});

