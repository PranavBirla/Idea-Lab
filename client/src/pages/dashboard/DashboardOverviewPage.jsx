import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Package,
  Inbox,
  CalendarClock,
  Bell,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatInr, formatIstDateTime } from '../../utils/format';
import { Badge, statusBadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { LoadingState } from '../../components/ui/States';
import { VerificationBadges } from '../../components/ui/VerificationBadges';

export function DashboardOverviewPage() {
  const { user } = useAuth();

  const { data: myListings, isLoading: l1 } = useQuery({
    queryKey: ['my-listings'],
    queryFn: async () => (await api.get('/listings/my-listings')).data?.data?.items || [],
  });

  const { data: incoming, isLoading: l2 } = useQuery({
    queryKey: ['incoming-bookings'],
    queryFn: async () => (await api.get('/bookings/incoming')).data?.data?.items || [],
  });

  const { data: myBookings, isLoading: l3 } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => (await api.get('/bookings/my-bookings')).data?.data?.items || [],
  });

  const { data: notifData } = useQuery({
    queryKey: ['notifications-summary'],
    queryFn: async () => (await api.get('/notifications?limit=5')).data?.data,
  });

  if (l1 || l2 || l3) return <LoadingState message="Loading your dashboard..." />;

  const pendingIncoming = (incoming || []).filter((b) => b.status === 'REQUESTED');
  const activeCount = [...(incoming || []), ...(myBookings || [])].filter((b) =>
    ['CONFIRMED', 'ACTIVE', 'RETURN_PENDING'].includes(b.status)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2421]">
            Hello, {user?.fullName}
          </h1>
          <div className="mt-1.5">
            <VerificationBadges verification={user?.verification} />
          </div>
        </div>

        <div className="flex gap-2">
          <Link to="/discover">
            <Button variant="secondary" size="sm">Browse Items</Button>
          </Link>
          <Link to="/dashboard/listings/new">
            <Button size="sm">
              <PlusCircle className="h-4 w-4" />
              Lend an Item
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6B736E]">
            <span>My Listings</span>
            <Package className="h-4 w-4 text-[#2F6F5E]" />
          </div>
          <p className="text-2xl font-bold">{myListings?.length || 0}</p>
          <Link to="/dashboard/listings" className="text-xs text-[#2F6F5E] hover:underline">
            Manage listings
          </Link>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6B736E]">
            <span>Pending Requests</span>
            <Inbox className="h-4 w-4 text-[#C45D3E]" />
          </div>
          <p className="text-2xl font-bold">{pendingIncoming.length}</p>
          <Link to="/dashboard/incoming" className="text-xs text-[#2F6F5E] hover:underline">
            Review incoming
          </Link>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6B736E]">
            <span>Active / Upcoming</span>
            <CalendarClock className="h-4 w-4 text-[#2F6F5E]" />
          </div>
          <p className="text-2xl font-bold">{activeCount}</p>
          <Link to="/dashboard/active" className="text-xs text-[#2F6F5E] hover:underline">
            View active rentals
          </Link>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[#6B736E]">
            <span>Unread Alerts</span>
            <Bell className="h-4 w-4 text-[#945B12]" />
          </div>
          <p className="text-2xl font-bold">{notifData?.unreadCount || 0}</p>
          <Link to="/dashboard/notifications" className="text-xs text-[#2F6F5E] hover:underline">
            Open notifications
          </Link>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Incoming borrow requests</h2>
            <Link to="/dashboard/incoming" className="text-xs text-[#2F6F5E] hover:underline">
              See all
            </Link>
          </div>
          {pendingIncoming.length > 0 ? (
            <div className="space-y-3">
              {pendingIncoming.slice(0, 4).map((b) => (
                <Link
                  key={b._id}
                  to={`/dashboard/bookings/${b._id}`}
                  className="block rounded-lg border border-[#E4DFD7] p-3 hover:bg-[#FAF8F5]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold truncate">
                      {b.listing?.title}
                    </span>
                    <Badge tone="amber">{b.status}</Badge>
                  </div>
                  <p className="text-xs text-[#525B56] mt-1">
                    From {b.borrower?.fullName} · {formatIstDateTime(b.requestedStart)}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#6B736E]">No pending incoming requests.</p>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent borrowing activity</h2>
            <Link to="/dashboard/bookings" className="text-xs text-[#2F6F5E] hover:underline">
              See all
            </Link>
          </div>
          {myBookings?.length > 0 ? (
            <div className="space-y-3">
              {myBookings.slice(0, 4).map((b) => (
                <Link
                  key={b._id}
                  to={`/dashboard/bookings/${b._id}`}
                  className="block rounded-lg border border-[#E4DFD7] p-3 hover:bg-[#FAF8F5]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold truncate">
                      {b.listing?.title}
                    </span>
                    <Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge>
                  </div>
                  <p className="text-xs text-[#525B56] mt-1">
                    {b.bookingCode} · {formatInr(b.amounts?.rentalCharge)}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#6B736E]">You haven’t requested any items yet.</p>
          )}
        </Card>
      </div>

      {!user?.verification?.phoneVerified && (
        <Card className="bg-[#E9F2EE]/60 border-[#CBE0D7] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-[#2F6F5E] mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#1F2421]">
                Boost neighbor trust with Phone &amp; College/ID verification
              </p>
              <p className="text-xs text-[#525B56]">
                Verified borrowers get faster approvals and unlock higher-value equipment.
              </p>
            </div>
          </div>
          <Link to="/dashboard/verification">
            <Button size="sm">Verify Now</Button>
          </Link>
        </Card>
      )}
    </div>
  );
}

