import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Star } from 'lucide-react';
import { api } from '../../services/api';
import { formatIstDateTime } from '../../utils/format';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ListingCard } from '../../components/ui/ListingCard';
import { EmptyState, LoadingState } from '../../components/ui/States';

export function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications-list'],
    queryFn: async () => (await api.get('/notifications?limit=40')).data?.data,
  });

  const markOne = useMutation({
    mutationFn: async (id) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const markAll = useMutation({
    mutationFn: async () => api.patch('/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  if (isLoading) return <LoadingState message="Loading notifications..." />;

  const items = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-[#525B56]">
            Booking requests, approvals, reminders, and verification updates.
          </p>
        </div>
        {data?.unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={() => markAll.mutate()}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        )}
      </div>

      {!items.length ? (
        <EmptyState icon={Bell} title="All caught up" description="No notifications yet." />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card
              key={n._id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.isRead ? 'border-[#2F6F5E]/40 bg-[#E9F2EE]/30' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{n.title}</span>
                  {!n.isRead && <Badge tone="sage">New</Badge>}
                </div>
                <p className="text-sm text-[#525B56]">{n.message}</p>
                <p className="text-[11px] text-[#8E9691]">
                  {formatIstDateTime(n.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.actionUrl && (
                  <Link to={n.actionUrl}>
                    <Button variant="secondary" size="sm">
                      Open
                    </Button>
                  </Link>
                )}
                {!n.isRead && (
                  <Button variant="ghost" size="sm" onClick={() => markOne.mutate(n._id)}>
                    Mark read
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function SavedItemsPage() {
  const { data: items, isLoading } = useQuery({
    queryKey: ['saved-listings'],
    queryFn: async () => (await api.get('/users/me/saved')).data?.data?.items || [],
  });

  if (isLoading) return <LoadingState message="Loading saved items..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Saved Items</h1>
        <p className="text-sm text-[#525B56]">Items you bookmarked for future rentals.</p>
      </div>

      {!items?.length ? (
        <EmptyState
          title="No saved items"
          description="Tap Save on any listing to keep it handy here."
          action={
            <Link to="/discover">
              <Button>Explore Listings</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <ListingCard key={item._id} listing={item} />
          ))}
        </div>
      )}
    </div>
  );
}

export function ReviewsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-reviews'],
    queryFn: async () => (await api.get('/reviews/me')).data?.data,
  });

  if (isLoading) return <LoadingState message="Loading your reviews..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reviews</h1>
        <p className="text-sm text-[#525B56]">
          Feedback from completed rentals in Bhopal.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h2 className="text-base font-semibold">Reviews received</h2>
          {data?.received?.length ? (
            data.received.map((r) => (
              <div key={r._id} className="border-t border-[#E4DFD7] pt-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{r.reviewer?.fullName}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#945B12]">
                    <Star className="h-3.5 w-3.5 fill-[#D99B26] text-[#D99B26]" />
                    {r.rating}/5
                  </span>
                </div>
                <p className="text-xs text-[#6B736E]">{r.listing?.title}</p>
                <p className="text-sm text-[#3F4742]">{r.comment}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-[#6B736E]">No reviews received yet.</p>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold">Reviews you wrote</h2>
          {data?.given?.length ? (
            data.given.map((r) => (
              <div key={r._id} className="border-t border-[#E4DFD7] pt-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">For {r.reviewee?.fullName}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#945B12]">
                    <Star className="h-3.5 w-3.5 fill-[#D99B26] text-[#D99B26]" />
                    {r.rating}/5
                  </span>
                </div>
                <p className="text-xs text-[#6B736E]">{r.listing?.title}</p>
                <p className="text-sm text-[#3F4742]">{r.comment}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-[#6B736E]">You haven’t written any reviews yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

