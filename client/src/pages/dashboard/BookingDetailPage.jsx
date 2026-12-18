import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  MapPin,
  MessageSquare,
  Star,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  CONDITION_LABELS,
  formatInr,
  formatIstDateTime,
  toIstInputValue,
} from '../../utils/format';
import { Badge, statusBadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ImageUploader } from '../../components/ui/ImageUploader';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { LoadingState, ErrorState } from '../../components/ui/States';

export function BookingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [handoverModal, setHandoverModal] = useState(null); // 'pickup' | 'return' | null
  const [handoverCondition, setHandoverCondition] = useState('GOOD');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [handoverPhotos, setHandoverPhotos] = useState([]);

  const [extOpen, setExtOpen] = useState(false);
  const [extNewEnd, setExtNewEnd] = useState('');
  const [extReason, setExtReason] = useState('');

  const [depositOpen, setDepositOpen] = useState(false);
  const [depositStatus, setDepositStatus] = useState('RECORDED');
  const [depositRef, setDepositRef] = useState('');
  const [depositNotes, setDepositNotes] = useState('');

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeCat, setDisputeCat] = useState('DAMAGED_ITEM');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [disputeFiles, setDisputeFiles] = useState([]);

  const { data: booking, isLoading, isError, refetch } = useQuery({
    queryKey: ['booking', id],
    queryFn: async () => (await api.get(`/bookings/${id}`)).data?.data?.booking,
  });

  const { data: bookingReviews } = useQuery({
    queryKey: ['booking-reviews', id],
    queryFn: async () => (await api.get(`/reviews/booking/${id}`)).data?.data?.reviews || [],
    enabled: Boolean(booking && booking.status === 'COMPLETED'),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['booking', id] });
    queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    queryClient.invalidateQueries({ queryKey: ['incoming-bookings'] });
  };

  const actionMutation = useMutation({
    mutationFn: async ({ method = 'patch', url, body = {} }) =>
      (await api[method](url, body)).data,
    onSuccess: (res) => {
      invalidate();
      toast.success(res?.message || 'Updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const handoverMutation = useMutation({
    mutationFn: async () =>
      (
        await api.patch(`/bookings/${id}/${handoverModal}`, {
          condition: handoverCondition,
          existingDamageNotes: handoverNotes,
          photographs: handoverPhotos,
        })
      ).data,
    onSuccess: (res) => {
      invalidate();
      setHandoverModal(null);
      setHandoverNotes('');
      setHandoverPhotos([]);
      toast.success(res?.message || 'Handover recorded');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const reviewMutation = useMutation({
    mutationFn: async () =>
      api.post('/reviews', {
        bookingId: id,
        rating: Number(reviewRating),
        comment: reviewComment,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking-reviews', id] });
      toast.success('Thank you! Your review has been posted.');
      setReviewComment('');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const disputeMutation = useMutation({
    mutationFn: async () =>
      api.post('/disputes', {
        bookingId: id,
        category: disputeCat,
        description: disputeDesc,
        evidence: disputeFiles,
      }),
    onSuccess: () => {
      invalidate();
      setDisputeOpen(false);
      toast.success('Dispute opened and support has been notified.');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const openChat = async () => {
    try {
      const { data } = await api.get(`/messaging/booking/${id}`);
      const convId = data?.data?.conversation?._id;
      navigate(`/dashboard/messages${convId ? `?conversation=${convId}` : ''}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (isLoading) return <LoadingState message="Loading booking details..." />;
  if (isError || !booking) return <ErrorState onRetry={refetch} />;

  const myId = String(user?.id || user?._id);
  const isLender = String(booking.lender?._id) === myId;
  const isBorrower = String(booking.borrower?._id) === myId;
  const alreadyReviewed = (bookingReviews || []).some(
    (r) => String(r.reviewer?._id || r.reviewer) === myId
  );

  const apiBase = import.meta.env.VITE_API_URL || '/api/v1';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{booking.pricingSnapshot?.listingTitle}</h1>
            <Badge tone={statusBadgeTone(booking.status)}>{booking.status}</Badge>
            {booking.overdueStatus?.isOverdue && (
              <Badge tone="danger">
                OVERDUE ({booking.overdueStatus.overdueHours}h)
              </Badge>
            )}
          </div>
          <p className="text-sm text-[#525B56] mt-1">
            Booking Code: <span className="font-mono font-medium">{booking.bookingCode}</span> · Role:{' '}
            <span className="font-medium">{isLender ? 'Lender' : 'Borrower'}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={openChat}>
            <MessageSquare className="h-4 w-4 text-[#2F6F5E]" />
            Message {isLender ? 'Borrower' : 'Lender'}
          </Button>
          {['CONFIRMED', 'ACTIVE', 'RETURN_PENDING', 'COMPLETED'].includes(booking.status) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDisputeOpen(true)}
            >
              <AlertTriangle className="h-4 w-4 text-[#C45D3E]" />
              Report Issue / Dispute
            </Button>
          )}
        </div>
      </div>

      {/* Primary Action Banner */}
      <Card className="bg-[#F3EFE8]/70 flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm">
          <p className="font-semibold">
            {formatIstDateTime(booking.requestedStart)} →{' '}
            {formatIstDateTime(booking.returnDeadline)} (IST)
          </p>
          <p className="text-xs text-[#525B56] mt-0.5">
            {isLender
              ? `Borrower: ${booking.borrower?.fullName} (@${booking.borrower?.username})`
              : `Lender: ${booking.lender?.fullName} (@${booking.lender?.username})`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {booking.status === 'REQUESTED' && isLender && (
            <>
              <Button
                size="sm"
                loading={actionMutation.isPending}
                onClick={() =>
                  actionMutation.mutate({ url: `/bookings/${id}/approve` })
                }
              >
                Approve &amp; Reserve Dates
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  actionMutation.mutate({
                    url: `/bookings/${id}/reject`,
                    body: { reason: 'Declined by lender' },
                  })
                }
              >
                Decline
              </Button>
            </>
          )}

          {['REQUESTED', 'CONFIRMED'].includes(booking.status) && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                actionMutation.mutate({
                  url: `/bookings/${id}/cancel`,
                  body: { reason: 'Cancelled before pickup' },
                })
              }
            >
              Cancel Booking
            </Button>
          )}

          {booking.status === 'CONFIRMED' && (
            <Button
              size="sm"
              onClick={() => {
                setHandoverModal('pickup');
              }}
            >
              Confirm Pickup Handover
            </Button>
          )}

          {['ACTIVE', 'RETURN_PENDING'].includes(booking.status) && (
            <>
              <Button
                size="sm"
                onClick={() => {
                  setHandoverModal('return');
                }}
              >
                {isBorrower ? 'Initiate / Confirm Return' : 'Confirm Item Return'}
              </Button>
              {isBorrower && booking.status === 'ACTIVE' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setExtNewEnd(toIstInputValue(new Date(new Date(booking.returnDeadline).getTime() + 24 * 3600 * 1000)));
                    setExtOpen(true);
                  }}
                >
                  Request Extension
                </Button>
              )}
              {isLender && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    actionMutation.mutate({ url: `/bookings/${id}/complete` })
                  }
                >
                  Mark Completed
                </Button>
              )}
            </>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Immutable Pricing Snapshot & Deposit */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Pricing Snapshot &amp; Deposit</h2>
            <Badge tone={statusBadgeTone(booking.depositStatus)}>
              Deposit: {booking.depositStatus}
            </Badge>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#525B56]">
                Rental ({booking.pricingSnapshot?.pricingTierUsed} · {booking.pricingSnapshot?.durationHours} hrs)
              </span>
              <span className="font-medium">{formatInr(booking.amounts?.rentalCharge)}</span>
            </div>
            {booking.amounts?.extensionCharges > 0 && (
              <div className="flex justify-between">
                <span className="text-[#525B56]">Approved extensions</span>
                <span className="font-medium">
                  {formatInr(booking.amounts.extensionCharges)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#525B56]">Deposit expectation</span>
              <span className="font-medium">{formatInr(booking.amounts?.depositAmount)}</span>
            </div>
            {booking.amounts?.lateFeeEvaluated > 0 && (
              <div className="flex justify-between text-[#B9382C]">
                <span>Evaluated late fee (informational)</span>
                <span className="font-medium">
                  {formatInr(booking.amounts.lateFeeEvaluated)}
                </span>
              </div>
            )}
            <div className="border-t border-[#E4DFD7] pt-2 flex justify-between font-semibold">
              <span>Total rental value</span>
              <span>{formatInr(booking.amounts?.totalFinalAmount)}</span>
            </div>
          </div>

          <p className="text-xs text-[#6B736E]">
            Saajha records deposit status for transparency and does not hold funds in escrow.
          </p>

          {booking.amounts?.depositAmount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setDepositStatus(booking.depositStatus);
                setDepositOpen(true);
              }}
            >
              Update Deposit Record
            </Button>
          )}
        </Card>

        {/* Pickup Location & Agreement */}
        <Card className="space-y-4">
          <h2 className="text-base font-semibold">Pickup Location &amp; Agreement</h2>

          <div className="rounded-lg border border-[#E4DFD7] bg-[#FAF8F5] p-3 text-sm space-y-1">
            <p className="inline-flex items-center gap-1.5 font-medium">
              <MapPin className="h-4 w-4 text-[#C45D3E]" />
              {booking.listing?.pickupLocation?.area}, {booking.listing?.pickupLocation?.city}
            </p>
            {booking.listing?.pickupLocation?.exactAddress ? (
              <p className="text-xs text-[#1F2421] pl-5">
                Exact address: {booking.listing.pickupLocation.exactAddress}
              </p>
            ) : (
              <p className="text-xs text-[#6B736E] pl-5">
                Exact address becomes visible after booking confirmation.
              </p>
            )}
          </div>

          <div className="space-y-2 text-xs text-[#525B56]">
            <p className="font-semibold text-[#1F2421]">
              Electronic Agreement ({booking.agreement?.version})
            </p>
            <p>
              Borrower accepted:{' '}
              {booking.agreement?.borrowerAcceptedAt
                ? formatIstDateTime(booking.agreement.borrowerAcceptedAt)
                : 'Pending'}
            </p>
            <p>
              Lender accepted:{' '}
              {booking.agreement?.lenderAcceptedAt
                ? formatIstDateTime(booking.agreement.lenderAcceptedAt)
                : 'Pending'}
            </p>
            <p className="font-mono text-[11px] truncate text-[#6B736E]">
              Hash: {booking.agreement?.hash}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`${apiBase}/bookings/${id}/agreement`}
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="secondary" size="sm">
                <FileText className="h-3.5 w-3.5" />
                View / Print Agreement
                <ExternalLink className="h-3 w-3" />
              </Button>
            </a>
            {((isBorrower && !booking.agreement?.borrowerAcceptedAt) ||
              (isLender && !booking.agreement?.lenderAcceptedAt)) && (
              <Button
                size="sm"
                onClick={() =>
                  actionMutation.mutate({ url: `/bookings/${id}/agreement/accept` })
                }
              >
                Accept Agreement Terms
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* Extension Requests */}
      {booking.extensionRequests?.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-base font-semibold">Extension Requests</h2>
          <div className="space-y-2">
            {booking.extensionRequests.map((ext) => (
              <div
                key={ext._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E4DFD7] p-3 text-sm"
              >
                <div>
                  <p className="font-medium">
                    Extend until {formatIstDateTime(ext.requestedNewEnd)} (+
                    {ext.additionalHours} hrs · +{formatInr(ext.additionalCharge)})
                  </p>
                  {ext.reason && (
                    <p className="text-xs text-[#525B56]">{ext.reason}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={statusBadgeTone(ext.status)}>{ext.status}</Badge>
                  {ext.status === 'PENDING' && isLender && (
                    <>
                      <Button
                        size="sm"
                        onClick={() =>
                          actionMutation.mutate({
                            url: `/bookings/${id}/extension/${ext._id}`,
                            body: { action: 'APPROVE' },
                          })
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          actionMutation.mutate({
                            url: `/bookings/${id}/extension/${ext._id}`,
                            body: { action: 'REJECT' },
                          })
                        }
                      >
                        Decline
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Handover Condition Evidence */}
      {(booking.pickupEvidence || booking.returnEvidence) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {booking.pickupEvidence && (
            <Card className="space-y-2">
              <h3 className="text-sm font-semibold">Pickup Handover Evidence</h3>
              <p className="text-xs text-[#525B56]">
                Condition: {CONDITION_LABELS[booking.pickupEvidence.condition] || booking.pickupEvidence.condition}
              </p>
              {booking.pickupEvidence.existingDamageNotes && (
                <p className="text-xs text-[#3F4742]">
                  Notes: {booking.pickupEvidence.existingDamageNotes}
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {booking.pickupEvidence.photographs?.map((p, idx) => (
                  <img
                    key={idx}
                    src={p.url}
                    alt="Pickup evidence"
                    className="h-16 w-20 rounded-md object-cover border border-[#E4DFD7]"
                  />
                ))}
              </div>
            </Card>
          )}
          {booking.returnEvidence && (
            <Card className="space-y-2">
              <h3 className="text-sm font-semibold">Return Handover Evidence</h3>
              <p className="text-xs text-[#525B56]">
                Condition: {CONDITION_LABELS[booking.returnEvidence.condition] || booking.returnEvidence.condition}
              </p>
              {booking.returnEvidence.existingDamageNotes && (
                <p className="text-xs text-[#3F4742]">
                  Notes: {booking.returnEvidence.existingDamageNotes}
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {booking.returnEvidence.photographs?.map((p, idx) => (
                  <img
                    key={idx}
                    src={p.url}
                    alt="Return evidence"
                    className="h-16 w-20 rounded-md object-cover border border-[#E4DFD7]"
                  />
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Review Section for Completed Bookings */}
      {booking.status === 'COMPLETED' && (
        <Card className="space-y-4">
          <h2 className="text-base font-semibold">Community Review</h2>
          {alreadyReviewed ? (
            <div className="flex items-center gap-2 text-sm text-[#2F6F5E]">
              <CheckCircle2 className="h-4 w-4" />
              You have submitted your review for this rental.
            </div>
          ) : (
            <div className="space-y-3 max-w-lg">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Rating:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    className="p-1"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        n <= reviewRating
                          ? 'fill-[#D99B26] text-[#D99B26]'
                          : 'text-[#CFC8BC]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <Textarea
                label="Share your experience"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Was communication smooth and item condition as described?"
              />
              <Button
                loading={reviewMutation.isPending}
                onClick={() => reviewMutation.mutate()}
              >
                Submit Review
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Handover Modal */}
      <Modal
        open={Boolean(handoverModal)}
        onClose={() => setHandoverModal(null)}
        title={
          handoverModal === 'pickup'
            ? 'Confirm Pickup Condition'
            : 'Confirm Return Condition'
        }
      >
        <div className="space-y-4">
          <Select
            label="Observed Item Condition"
            value={handoverCondition}
            onChange={(e) => setHandoverCondition(e.target.value)}
          >
            {Object.entries(CONDITION_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </Select>
          <Textarea
            label="Condition & Accessories Notes"
            value={handoverNotes}
            onChange={(e) => setHandoverNotes(e.target.value)}
            placeholder="Confirm accessories present and note any existing scuffs or wear..."
          />
          <ImageUploader
            label="Condition Photos"
            files={handoverPhotos}
            onChange={setHandoverPhotos}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setHandoverModal(null)}>
              Cancel
            </Button>
            <Button
              loading={handoverMutation.isPending}
              onClick={() => handoverMutation.mutate()}
            >
              Confirm Handover
            </Button>
          </div>
        </div>
      </Modal>

      {/* Extension Modal */}
      <Modal
        open={extOpen}
        onClose={() => setExtOpen(false)}
        title="Request Rental Extension"
      >
        <div className="space-y-4">
          <Input
            label="New Return Date & Time (IST)"
            type="datetime-local"
            value={extNewEnd}
            onChange={(e) => setExtNewEnd(e.target.value)}
          />
          <Textarea
            label="Reason"
            value={extReason}
            onChange={(e) => setExtReason(e.target.value)}
            placeholder="Need one extra day for my shoot..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setExtOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={actionMutation.isPending}
              onClick={() => {
                actionMutation.mutate(
                  {
                    method: 'post',
                    url: `/bookings/${id}/extension`,
                    body: { requestedNewEnd: extNewEnd, reason: extReason },
                  },
                  { onSuccess: () => setExtOpen(false) }
                );
              }}
            >
              Send Request
            </Button>
          </div>
        </div>
      </Modal>

      {/* Deposit Record Modal */}
      <Modal
        open={depositOpen}
        onClose={() => setDepositOpen(false)}
        title="Update Deposit Record"
      >
        <div className="space-y-4">
          <Select
            label="Deposit Status"
            value={depositStatus}
            onChange={(e) => setDepositStatus(e.target.value)}
          >
            <option value="EXPECTED">Expected</option>
            <option value="RECORDED">Recorded (received directly)</option>
            <option value="REFUND_PENDING">Refund Pending</option>
            <option value="REFUNDED">Refunded</option>
            <option value="PARTIALLY_WITHHELD">Partially Withheld</option>
          </Select>
          <Input
            label="Confirmed Transaction Reference (optional)"
            value={depositRef}
            onChange={(e) => setDepositRef(e.target.value)}
            placeholder="UPI / bank reference if applicable"
          />
          <Textarea
            label="Notes"
            value={depositNotes}
            onChange={(e) => setDepositNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDepositOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                actionMutation.mutate(
                  {
                    url: `/bookings/${id}/deposit`,
                    body: {
                      depositStatus,
                      transactionReference: depositRef,
                      notes: depositNotes,
                    },
                  },
                  { onSuccess: () => setDepositOpen(false) }
                )
              }
            >
              Save Record
            </Button>
          </div>
        </div>
      </Modal>

      {/* Open Dispute Modal */}
      <Modal
        open={disputeOpen}
        onClose={() => setDisputeOpen(false)}
        title="Open Rental Dispute"
      >
        <div className="space-y-4">
          <Select
            label="Dispute Category"
            value={disputeCat}
            onChange={(e) => setDisputeCat(e.target.value)}
          >
            <option value="DAMAGED_ITEM">Damaged item</option>
            <option value="ITEM_NOT_RETURNED">Item not returned</option>
            <option value="LOST_ITEM">Lost item</option>
            <option value="DEPOSIT_DISPUTE">Deposit dispute</option>
            <option value="LATE_RETURN">Late return</option>
            <option value="INCORRECT_ITEM_CONDITION">Incorrect item condition</option>
            <option value="FRAUD">Suspected fraud</option>
            <option value="OTHER">Other</option>
          </Select>
          <Textarea
            label="Describe what happened"
            value={disputeDesc}
            onChange={(e) => setDisputeDesc(e.target.value)}
            placeholder="Provide clear timeline and details for our support team..."
          />
          <ImageUploader
            label="Supporting Evidence (Private)"
            endpoint="/uploads/private"
            fieldName="files"
            files={disputeFiles}
            onChange={setDisputeFiles}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDisputeOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={disputeMutation.isPending}
              disabled={disputeDesc.trim().length < 15}
              onClick={() => disputeMutation.mutate()}
            >
              Submit Dispute
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
