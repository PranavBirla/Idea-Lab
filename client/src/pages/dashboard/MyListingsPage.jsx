import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, PauseCircle, PlayCircle, PlusCircle, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatInr } from '../../utils/format';
import { Badge, statusBadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, LoadingState } from '../../components/ui/States';

export function MyListingsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: items, isLoading } = useQuery({
    queryKey: ['my-listings'],
    queryFn: async () => (await api.get('/listings/my-listings')).data?.data?.items || [],
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      await api.patch(`/listings/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      toast.success('Listing status updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/listings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      toast.success('Listing archived');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading your listings..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My Listings</h1>
          <p className="text-sm text-[#525B56]">
            Manage items you share with the Bhopal community.
          </p>
        </div>
        <Link to="/dashboard/listings/new">
          <Button>
            <PlusCircle className="h-4 w-4" />
            Add New Listing
          </Button>
        </Link>
      </div>

      {!items?.length ? (
        <EmptyState
          title="No listings yet"
          description="List unused cameras, tools, instruments, books, or camping gear to earn safely."
          action={
            <Link to="/dashboard/listings/new">
              <Button>Create your first listing</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4 min-w-0">
                <img
                  src={
                    item.images?.[0]?.url ||
                    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=400&q=60'
                  }
                  alt={item.title}
                  className="h-20 w-24 rounded-lg object-cover bg-[#F3EFE8] shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/listings/${item._id}`}
                      className="text-base font-semibold hover:text-[#2F6F5E] truncate"
                    >
                      {item.title}
                    </Link>
                    <Badge tone={statusBadgeTone(item.status)}>{item.status}</Badge>
                  </div>
                  <p className="text-xs text-[#525B56]">
                    {item.category?.name} · {item.pickupLocation?.area} ·{' '}
                    {item.pricing?.isFree
                      ? 'Free'
                      : `${formatInr(item.pricing?.daily || item.pricing?.hourly || 0)}/day`}
                  </p>
                  {item.moderationFlag?.reason && (
                    <p className="text-xs text-[#945B12]">{item.moderationFlag.reason}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link to={`/dashboard/listings/${item._id}/edit`}>
                  <Button variant="secondary" size="sm">
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                </Link>
                {item.status === 'PUBLISHED' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      statusMutation.mutate({ id: item._id, status: 'PAUSED' })
                    }
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    Pause
                  </Button>
                )}
                {item.status === 'PAUSED' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      statusMutation.mutate({ id: item._id, status: 'PUBLISHED' })
                    }
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    Publish
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteMutation.mutate(item._id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#B9382C]" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

