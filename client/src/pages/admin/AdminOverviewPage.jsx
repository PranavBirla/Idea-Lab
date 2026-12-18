import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import { Card } from '../../components/ui/Card';
import { LoadingState } from '../../components/ui/States';

export function AdminOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get('/admin/overview')).data?.data,
  });

  if (isLoading) return <LoadingState message="Loading platform metrics..." />;

  const metrics = [
    { label: 'Total Users', value: data?.users?.total ?? 0, sub: `${data?.users?.verified ?? 0} verified` },
    { label: 'Active Listings', value: data?.listings?.active ?? 0, sub: `${data?.listings?.underReview ?? 0} under review` },
    { label: 'Pending Requests', value: data?.bookings?.requested ?? 0, sub: `${data?.bookings?.confirmed ?? 0} confirmed` },
    { label: 'Active Rentals', value: data?.bookings?.active ?? 0, sub: `${data?.bookings?.overdue ?? 0} overdue` },
    { label: 'Completed Rentals', value: data?.bookings?.completed ?? 0, sub: `${data?.bookings?.cancelled ?? 0} cancelled` },
    { label: 'Open Disputes', value: data?.operations?.openDisputes ?? 0, sub: `${data?.operations?.openTickets ?? 0} open tickets` },
    { label: 'Pending Verifications', value: data?.operations?.pendingVerifications ?? 0, sub: 'Manual review queue' },
    { label: 'User Reports', value: data?.operations?.openReports ?? 0, sub: `${data?.users?.suspended ?? 0} suspended accounts` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Overview &amp; Analytics</h1>
        <p className="text-sm text-[#525B56]">
          Live community health, booking activity, and moderation queues.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <Card key={m.label} className="space-y-1">
            <p className="text-xs text-[#6B736E]">{m.label}</p>
            <p className="text-2xl font-bold text-[#1F2421]">{m.value}</p>
            <p className="text-xs text-[#525B56]">{m.sub}</p>
          </Card>
        ))}
      </div>

      <Card className="space-y-3">
        <h2 className="text-base font-semibold">Listings by Category</h2>
        {data?.listingsByCategory?.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.listingsByCategory.map((c) => (
              <div
                key={c._id || c.name}
                className="flex items-center justify-between rounded-lg border border-[#E4DFD7] px-3 py-2 text-sm"
              >
                <span>{c.name || 'Uncategorized'}</span>
                <span className="font-semibold">{c.count}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#6B736E]">No category breakdown yet.</p>
        )}
      </Card>
    </div>
  );
}

