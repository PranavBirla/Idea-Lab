import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, MapPin, Star } from 'lucide-react';
import { api } from '../../services/api';
import { formatIstDate } from '../../utils/format';
import { Card } from '../../components/ui/Card';
import { ListingCard } from '../../components/ui/ListingCard';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/States';
import { VerificationBadges } from '../../components/ui/VerificationBadges';

export function PublicProfilePage() {
  const { id } = useParams();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-profile', id],
    queryFn: async () => {
      const { data: res } = await api.get(`/users/${id}`);
      return res?.data;
    },
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['public-reviews', id],
    queryFn: async () => {
      const { data: res } = await api.get(`/users/${id}/reviews`);
      return res?.data?.items || [];
    },
  });

  if (isLoading) return <LoadingState message="Loading profile..." />;
  if (isError || !data?.user) return <ErrorState onRetry={refetch} />;

  const { user, listings } = data;
  const totalCompleted =
    (user.stats?.completedRentalsAsLender || 0) +
    (user.stats?.completedRentalsAsBorrower || 0);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 rounded-full bg-[#E9F2EE] border border-[#CBE0D7] flex items-center justify-center text-lg font-bold text-[#225447] overflow-hidden">
                {user.profile?.avatarUrl ? (
                  <img
                    src={user.profile.avatarUrl}
                    alt={user.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user.fullName?.charAt(0)
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#1F2421]">{user.fullName}</h1>
                <p className="text-sm text-[#6B736E]">@{user.username}</p>
              </div>
            </div>
            {user.profile?.bio && (
              <p className="text-sm text-[#3F4742] max-w-2xl pt-1">
                {user.profile.bio}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#525B56] pt-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#C45D3E]" />
                {user.profile?.area ? `${user.profile.area}, ` : ''}
                {user.profile?.city || 'Bhopal'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Member since {formatIstDate(user.createdAt)}
              </span>
            </div>
            <div className="pt-2">
              <VerificationBadges verification={user.verification} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t md:border-t-0 md:border-l border-[#E4DFD7] pt-4 md:pt-0 md:pl-6 text-center">
            <div>
              <p className="text-xl font-bold text-[#1F2421] flex items-center justify-center gap-1">
                {user.stats?.ratingCount > 0 ? user.stats.ratingAvg : '—'}
                <Star className="h-4 w-4 fill-[#D99B26] text-[#D99B26]" />
              </p>
              <p className="text-xs text-[#6B736E]">
                {user.stats?.ratingCount || 0} reviews
              </p>
            </div>
            <div>
              <p className="text-xl font-bold text-[#1F2421]">{totalCompleted}</p>
              <p className="text-xs text-[#6B736E]">Completed rentals</p>
            </div>
            <div>
              <p className="text-xl font-bold text-[#1F2421]">{listings?.length || 0}</p>
              <p className="text-xs text-[#6B736E]">Active listings</p>
            </div>
          </div>
        </div>
      </Card>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Shared items</h2>
        {listings?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>
        ) : (
          <EmptyState title="No active listings" description="This member currently has no published items." />
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Community reviews</h2>
        {reviewsData?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviewsData.map((rev) => (
              <Card key={rev._id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    {rev.reviewer?.fullName || 'Community Member'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#945B12]">
                    <Star className="h-3.5 w-3.5 fill-[#D99B26] text-[#D99B26]" />
                    {rev.rating}/5
                  </span>
                </div>
                {rev.listing?.title && (
                  <p className="text-xs text-[#6B736E]">Item: {rev.listing.title}</p>
                )}
                <p className="text-sm text-[#3F4742]">{rev.comment}</p>
                <p className="text-[11px] text-[#8E9691]">{formatIstDate(rev.createdAt)}</p>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState title="No reviews yet" description="Reviews appear once rentals are completed." />
        )}
      </section>
    </div>
  );
}

