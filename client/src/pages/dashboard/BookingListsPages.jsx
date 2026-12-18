import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X, ArrowRight } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatInr, formatIstDateTime } from '../../utils/format';
import { Badge, statusBadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, LoadingState } from '../../components/ui/States';

export function IncomingRequestsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: bookings, isLoading } = useQuery({
    queryKey: ['incoming-bookings'],
    queryFn: async () => (await api.get('/bookings/incoming')).data?.data?.items || [],
  });

  const approveMutation = useMutation({
    mutationFn: async (id) => api.patch(`/bookings/${id}/approve`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incoming-bookings'] });
      toast.success('Booking approved and dates reserved!');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const rejectMutation = useMutation({
    mutationFn: async (id) => api.patch(`/bookings/${id}/reject`, { reason: 'Unavailable for requested dates' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incoming-bookings'] });
      toast.info('Request declined');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading incoming requests..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Incoming Lending Requests</h1>
        <p className="text-sm text-[#525B56]">
          Review borrower profiles and approve or decline rental requests.
        </p>
      </div>

      {!bookings?.length ? (
        <EmptyState
          title="No incoming requests yet"
          description="When neighbors request your shared items, they will appear here."
        />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Card key={b._id} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-base">{b.listing?.title}</span>
                  <Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge>
                  <span className="text-xs text-[#6B736E]">{b.bookingCode}</span>
                </div>
                <p className="text-sm text-[#525B56]">
                  Borrower:{' '}
                  <Link
                    to={`/users/${b.borrower?._id}`}
                    className="font-medium text-[#2F6F5E] hover:underline"
                  >
                    {b.borrower?.fullName}
                  </Link>{' '}
                  · {formatIstDateTime(b.requestedStart)} → {formatIstDateTime(b.returnDeadline)}
                </p>
                <p className="text-xs text-[#6B736E]">
                  Rental: {formatInr(b.amounts?.rentalCharge)} · Deposit expectation:{' '}
                  {formatInr(b.amounts?.depositAmount)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === 'REQUESTED' && (
                  <>
                    <Button
                      size="sm"
                      loading={approveMutation.isPending}
                      onClick={() => approveMutation.mutate(b._id)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={rejectMutation.isPending}
                      onClick={() => rejectMutation.mutate(b._id)}
                    >
                      <X className="h-3.5 w-3.5" />
                      Decline
                    </Button>
                  </>
                )}
                <Link to={`/dashboard/bookings/${b._id}`}>
                  <Button variant="ghost" size="sm">
                    Details <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function MyBookingsPage() {
  const { data: bookings, isLoading } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => (await api.get('/bookings/my-bookings')).data?.data?.items || [],
  });

  if (isLoading) return <LoadingState message="Loading your borrowing history..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">My Borrowing Requests &amp; History</h1>
        <p className="text-sm text-[#525B56]">
          Track approvals, exact pickup instructions, agreements, and returns.
        </p>
      </div>

      {!bookings?.length ? (
        <EmptyState
          title="No borrowing requests yet"
          description="Discover tools, cameras, and gear in Bhopal to request your first rental."
          action={
            <Link to="/discover">
              <Button>Explore Listings</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Card key={b._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-base">{b.listing?.title}</span>
                  <Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge>
                  <span className="text-xs text-[#6B736E]">{b.bookingCode}</span>
                </div>
                <p className="text-sm text-[#525B56]">
                  Lender: {b.lender?.fullName} · {formatIstDateTime(b.requestedStart)} →{' '}
                  {formatIstDateTime(b.returnDeadline)}
                </p>
                <p className="text-xs text-[#6B736E]">
                  Rental: {formatInr(b.amounts?.rentalCharge)} · Deposit:{' '}
                  {formatInr(b.amounts?.depositAmount)} ({b.depositStatus})
                </p>
              </div>
              <Link to={`/dashboard/bookings/${b._id}`}>
                <Button variant="secondary" size="sm">
                  Open Booking <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ActiveRentalsPage() {
  const { data: incoming, isLoading: l1 } = useQuery({
    queryKey: ['incoming-bookings'],
    queryFn: async () => (await api.get('/bookings/incoming')).data?.data?.items || [],
  });
  const { data: mine, isLoading: l2 } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => (await api.get('/bookings/my-bookings')).data?.data?.items || [],
  });

  if (l1 || l2) return <LoadingState message="Loading active rentals..." />;

  const active = [...(incoming || []), ...(mine || [])].filter((b) =>
    ['CONFIRMED', 'ACTIVE', 'RETURN_PENDING', 'DISPUTED'].includes(b.status)
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Active &amp; Upcoming Rentals</h1>
        <p className="text-sm text-[#525B56]">
          Coordinate pickups, confirm condition evidence, and track return deadlines.
        </p>
      </div>

      {!active.length ? (
        <EmptyState
          title="No active rentals right now"
          description="Confirmed and active rentals across both your lending and borrowing appear here."
        />
      ) : (
        <div className="space-y-3">
          {active.map((b) => (
            <Card key={b._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{b.listing?.title}</span>
                  <Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge>
                  {b.overdueStatus?.isOverdue && (
                    <Badge tone="danger">OVERDUE ({b.overdueStatus.overdueHours}h)</Badge>
                  )}
                </div>
                <p className="text-xs text-[#525B56]">
                  {b.bookingCode} · Return deadline: {formatIstDateTime(b.returnDeadline)}
                </p>
              </div>
              <Link to={`/dashboard/bookings/${b._id}`}>
                <Button size="sm">Manage Handover</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

