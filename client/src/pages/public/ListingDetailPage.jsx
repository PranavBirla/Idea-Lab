import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Flag,
  Heart,
  MapPin,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { DateTime } from 'luxon';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  CONDITION_LABELS,
  IST_ZONE,
  formatInr,
  formatIstDateTime,
  toIstInputValue,
} from '../../utils/format';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DateRangePicker } from '../../components/ui/DateRangePicker';
import { MapPreview } from '../../components/ui/MapPreview';
import { Modal } from '../../components/ui/Modal';
import { Textarea, Select } from '../../components/ui/Input';
import { LoadingState, ErrorState } from '../../components/ui/States';
import { VerificationBadges } from '../../components/ui/VerificationBadges';

export function ListingDetailPage() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const defaultStart = DateTime.now()
    .setZone(IST_ZONE)
    .plus({ hours: 4 })
    .startOf('hour')
    .toJSDate();
  const defaultEnd = DateTime.fromJSDate(defaultStart, { zone: IST_ZONE })
    .plus({ days: 2 })
    .toJSDate();

  const [startVal, setStartVal] = useState(toIstInputValue(defaultStart));
  const [endVal, setEndVal] = useState(toIstInputValue(defaultEnd));
  const [borrowerNote, setBorrowerNote] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState('OTHER');
  const [reportReason, setReportReason] = useState('');

  const { data: listing, isLoading, isError, refetch } = useQuery({
    queryKey: ['listing', id],
    queryFn: async () => {
      const { data } = await api.get(`/listings/${id}`);
      return data?.data?.listing;
    },
  });

  const { data: availData } = useQuery({
    queryKey: ['listing-availability', id],
    queryFn: async () => {
      const { data } = await api.get(`/availability/listing/${id}`);
      return data?.data?.blocks || [];
    },
    enabled: Boolean(id),
  });

  const {
    data: quote,
    isFetching: quoteLoading,
    error: quoteError,
    refetch: fetchQuote,
  } = useQuery({
    queryKey: ['quote', id, startVal, endVal],
    queryFn: async () => {
      const { data } = await api.post('/pricing/quote', {
        listingId: id,
        start: startVal,
        end: endVal,
      });
      return data?.data?.quote;
    },
    enabled: Boolean(listing && startVal && endVal),
    retry: false,
  });

  useEffect(() => {
    if (listing && startVal && endVal) {
      fetchQuote();
    }
  }, [listing, startVal, endVal, fetchQuote]);

  const bookingMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/bookings', {
        listingId: id,
        start: startVal,
        end: endVal,
        borrowerNote,
      });
      return data?.data?.booking;
    },
    onSuccess: (booking) => {
      toast.success('Borrow request sent! Waiting for lender approval.');
      navigate(`/dashboard/bookings/${booking._id}`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Could not submit booking request'));
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/users/me/saved/${id}`);
      return data?.data;
    },
    onSuccess: (res) => {
      refreshUser();
      toast.success(res.saved ? 'Saved to your favourites' : 'Removed from saved');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const reportMutation = useMutation({
    mutationFn: async () => {
      await api.post('/disputes/report-user', {
        reportedUserId: listing.owner._id,
        listingId: listing._id,
        category: reportCategory,
        reason: reportReason,
      });
    },
    onSuccess: () => {
      toast.success('Report submitted to moderators.');
      setReportOpen(false);
      setReportReason('');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading listing details..." />;
  if (isError || !listing) return <ErrorState onRetry={refetch} />;

  const images = listing.images?.length
    ? listing.images
    : [
        {
          url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80',
          caption: listing.title,
        },
      ];

  const isOwner = user && String(user.id || user._id) === String(listing.owner?._id);
  const isSaved = user?.savedListings?.some((lid) => String(lid) === String(listing._id));
  const approxCoords = listing.pickupLocation?.approximateLocation?.coordinates || [
    77.4126,
    23.2599,
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Photos & Item Info */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-[#E4DFD7] bg-[#F3EFE8] aspect-[4/3]">
              <img
                src={images[activeImageIdx]?.url || images[0].url}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={`${img.url}-${i}`}
                    type="button"
                    onClick={() => setActiveImageIdx(i)}
                    className={`h-16 w-20 rounded-lg overflow-hidden border-2 shrink-0 ${
                      i === activeImageIdx ? 'border-[#2F6F5E]' : 'border-transparent'
                    }`}
                  >
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {listing.category?.name && (
                    <Badge tone="sage">{listing.category.name}</Badge>
                  )}
                  <Badge tone="neutral">
                    {CONDITION_LABELS[listing.condition] || listing.condition}
                  </Badge>
                  {listing.subcategory && <Badge>{listing.subcategory}</Badge>}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2421]">
                  {listing.title}
                </h1>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-[#525B56]">
                  <MapPin className="h-4 w-4 text-[#C45D3E]" />
                  {listing.pickupLocation?.area}, {listing.pickupLocation?.city}
                </p>
              </div>

              {user && !isOwner && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => saveMutation.mutate()}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isSaved ? 'fill-[#C45D3E] text-[#C45D3E]' : ''
                      }`}
                    />
                    {isSaved ? 'Saved' : 'Save'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setReportOpen(true)}
                  >
                    <Flag className="h-4 w-4" />
                    Report
                  </Button>
                </div>
              )}
            </div>

            <Card>
              <h2 className="text-base font-semibold mb-2">About this item</h2>
              <p className="text-sm text-[#3F4742] whitespace-pre-line leading-relaxed">
                {listing.description}
              </p>

              <div className="mt-4 pt-4 border-t border-[#E4DFD7] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[#6B736E] block">Brand / Model</span>
                  <span className="font-medium text-[#1F2421]">
                    {[listing.brand, listing.modelName].filter(Boolean).join(' ') || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[#6B736E] block">Est. Replacement Value</span>
                  <span className="font-medium text-[#1F2421]">
                    {formatInr(listing.estimatedReplacementValue)}
                  </span>
                </div>
                <div>
                  <span className="text-[#6B736E] block">Min / Max Duration</span>
                  <span className="font-medium text-[#1F2421]">
                    {listing.minDurationHours}h – {listing.maxDurationDays}d
                  </span>
                </div>
                <div>
                  <span className="text-[#6B736E] block">Security Deposit</span>
                  <span className="font-medium text-[#1F2421]">
                    {listing.pricing?.isFree
                      ? 'Not required'
                      : formatInr(listing.securityDeposit)}
                  </span>
                </div>
              </div>

              {listing.accessoriesIncluded?.length > 0 && (
                <div className="mt-4 pt-4 border-t border-[#E4DFD7]">
                  <p className="text-xs font-semibold text-[#525B56] mb-2">
                    Included accessories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {listing.accessoriesIncluded.map((acc) => (
                      <span
                        key={acc}
                        className="inline-flex items-center gap-1 rounded-md bg-[#FAF8F5] border border-[#E4DFD7] px-2.5 py-1 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#2F6F5E]" />
                        {acc}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {listing.usageGuidelines && (
                <div className="mt-4 pt-4 border-t border-[#E4DFD7]">
                  <p className="text-xs font-semibold text-[#525B56] mb-1">
                    Lender care guidelines
                  </p>
                  <p className="text-sm text-[#525B56]">{listing.usageGuidelines}</p>
                </div>
              )}
            </Card>

            {/* Approximate Location Map */}
            <Card>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-base font-semibold">Approximate pickup area</h2>
                  <p className="text-xs text-[#6B736E]">
                    Exact pickup address is shared privately only after booking confirmation.
                  </p>
                </div>
              </div>
              <MapPreview
                lat={approxCoords[1]}
                lng={approxCoords[0]}
                area={listing.pickupLocation?.area}
                city={listing.pickupLocation?.city}
                height="h-56"
              />
            </Card>
          </div>
        </div>

        {/* Right: Pricing Calculator, Booking Request & Lender Card */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#E4DFD7] pb-3">
              <div>
                <span className="text-2xl font-bold text-[#1F2421]">
                  {listing.pricing?.isFree
                    ? 'Free'
                    : formatInr(
                        listing.pricing?.daily ||
                          listing.pricing?.hourly ||
                          listing.pricing?.weekly ||
                          listing.pricing?.monthly ||
                          0
                      )}
                </span>
                {!listing.pricing?.isFree && (
                  <span className="text-xs text-[#6B736E] ml-1">
                    / {listing.pricing?.daily ? 'day' : listing.pricing?.hourly ? 'hour' : 'period'}
                  </span>
                )}
              </div>
              <div className="text-right text-xs text-[#525B56]">
                {listing.pricing?.hourly ? <span>{formatInr(listing.pricing.hourly)}/hr · </span> : null}
                {listing.pricing?.weekly ? <span>{formatInr(listing.pricing.weekly)}/wk</span> : null}
              </div>
            </div>

            <DateRangePicker
              startValue={startVal}
              endValue={endVal}
              onStartChange={setStartVal}
              onEndChange={setEndVal}
              minStart={toIstInputValue(new Date())}
            />

            {quoteLoading && (
              <p className="text-xs text-[#6B736E]">Calculating pricing on server...</p>
            )}

            {quoteError && (
              <div className="rounded-lg border border-[#F5C6C2] bg-[#FDECEC] px-3 py-2 text-xs text-[#9B2920]">
                {quoteError?.response?.data?.message || 'Select valid dates to get a quote.'}
              </div>
            )}

            {quote && (
              <div className="rounded-lg border border-[#E4DFD7] bg-[#FAF8F5] p-3.5 space-y-2 text-sm">
                <div className="flex justify-between text-[#525B56]">
                  <span>
                    Rental ({quote.pricingTierUsed.toLowerCase()} · {quote.durationHours} hrs)
                  </span>
                  <span className="font-medium text-[#1F2421]">
                    {formatInr(quote.rentalCharge)}
                  </span>
                </div>
                <div className="flex justify-between text-[#525B56]">
                  <span>Refundable deposit expectation</span>
                  <span className="font-medium text-[#1F2421]">
                    {formatInr(quote.depositAmount)}
                  </span>
                </div>
                <div className="border-t border-[#E4DFD7] pt-2 flex justify-between font-semibold text-[#1F2421]">
                  <span>Total indicative amount</span>
                  <span>{formatInr(quote.totalIndicativeAmount)}</span>
                </div>
                <p className="text-[11px] text-[#6B736E] leading-snug">
                  Saajha does not hold deposits in escrow. Deposit &amp; handover records are documented transparently between borrower and lender.
                </p>
              </div>
            )}

            {isOwner ? (
              <div className="rounded-lg bg-[#F3EFE8] p-3 text-xs text-[#525B56] flex items-center justify-between">
                <span>This is your listing.</span>
                <Link to={`/dashboard/listings/${listing._id}/edit`} className="font-semibold text-[#2F6F5E] underline">
                  Edit listing
                </Link>
              </div>
            ) : (
              <>
                <Textarea
                  label="Message to lender (optional)"
                  placeholder="Share how you'll use the item and your preferred pickup window..."
                  value={borrowerNote}
                  onChange={(e) => setBorrowerNote(e.target.value)}
                  rows={2}
                />
                {user ? (
                  <Button
                    className="w-full"
                    size="lg"
                    loading={bookingMutation.isPending}
                    disabled={!quote || Boolean(quoteError)}
                    onClick={() => bookingMutation.mutate()}
                  >
                    Send Borrow Request
                  </Button>
                ) : (
                  <Link to="/login" className="block">
                    <Button className="w-full" size="lg">
                      Log in to Request Item
                    </Button>
                  </Link>
                )}
              </>
            )}
          </Card>

          {/* Lender Trust Card */}
          {listing.owner && (
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#6B736E]">Shared by neighbor</p>
                  <Link
                    to={`/users/${listing.owner._id}`}
                    className="text-base font-semibold text-[#1F2421] hover:text-[#2F6F5E]"
                  >
                    {listing.owner.fullName}
                  </Link>
                  <p className="text-xs text-[#6B736E]">@{listing.owner.username}</p>
                </div>
                {listing.owner.stats?.ratingCount > 0 && (
                  <div className="flex items-center gap-1 rounded-lg bg-[#FDF4E7] px-2.5 py-1 text-xs font-semibold text-[#945B12]">
                    <Star className="h-3.5 w-3.5 fill-[#D99B26] text-[#D99B26]" />
                    {listing.owner.stats.ratingAvg} ({listing.owner.stats.ratingCount})
                  </div>
                )}
              </div>

              <VerificationBadges verification={listing.owner.verification} />

              <div className="text-xs text-[#525B56] pt-2 border-t border-[#E4DFD7] flex justify-between">
                <span>
                  Completed lends: {listing.owner.stats?.completedRentalsAsLender || 0}
                </span>
                <Link
                  to={`/users/${listing.owner._id}`}
                  className="font-medium text-[#2F6F5E] hover:underline"
                >
                  View profile &amp; reviews
                </Link>
              </div>
            </Card>
          )}

          {/* Upcoming Unavailable Dates */}
          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#2F6F5E]" />
              <h3 className="text-sm font-semibold">Reserved / blocked windows</h3>
            </div>
            {availData?.length > 0 ? (
              <ul className="space-y-2 text-xs text-[#525B56]">
                {availData.slice(0, 6).map((b) => (
                  <li
                    key={b._id}
                    className="rounded-lg bg-[#FAF8F5] border border-[#E4DFD7] px-3 py-2 flex justify-between gap-2"
                  >
                    <span>
                      {formatIstDateTime(b.start)} → {formatIstDateTime(b.end)}
                    </span>
                    <Badge tone="neutral">{b.type === 'BOOKING' ? 'Booked' : 'Blocked'}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#6B736E]">
                No upcoming reserved dates — open for requests.
              </p>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report listing or neighbor"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg bg-[#FDF4E7] p-3 text-xs text-[#7B4B0D]">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Moderators review all safety and prohibited-item reports promptly.
            </span>
          </div>
          <Select
            label="Reason category"
            value={reportCategory}
            onChange={(e) => setReportCategory(e.target.value)}
          >
            <option value="PROHIBITED_ITEM">Prohibited or unsafe item</option>
            <option value="SUSPECTED_FRAUD">Suspected fraud / misleading pricing</option>
            <option value="SPAM">Spam or duplicate</option>
            <option value="OTHER">Other concern</option>
          </Select>
          <Textarea
            label="Details"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe what looks wrong..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={reportMutation.isPending}
              disabled={reportReason.trim().length < 10}
              onClick={() => reportMutation.mutate()}
            >
              Submit Report
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

