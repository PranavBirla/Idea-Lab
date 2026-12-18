import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, statusBadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { LoadingState } from '../../components/ui/States';

export function AdminUsersPage() {
  const [q, setQ] = useState('');
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users', q],
    queryFn: async () => (await api.get(`/admin/users?q=${encodeURIComponent(q)}`)).data?.data?.items || [],
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, accountStatus }) =>
      api.patch(`/admin/users/${id}/status`, {
        accountStatus,
        reason: accountStatus === 'SUSPENDED' ? 'Suspended by admin' : 'Reinstated',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Account status updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const roleMutation = useMutation({
    mutationFn: async ({ id, role }) => api.patch(`/admin/users/${id}/role`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Role updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading users..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">User Management</h1>
        <div className="w-full sm:w-64">
          <Input
            placeholder="Search name, email, username..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-3">
        {(users || []).map((u) => (
          <Card key={u._id} className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{u.fullName}</span>
                <Badge tone={statusBadgeTone(u.accountStatus)}>{u.accountStatus}</Badge>
                <Badge>{u.role}</Badge>
              </div>
              <p className="text-xs text-[#525B56]">
                {u.email} · @{u.username} · {u.profile?.city}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={u.role}
                onChange={(e) => roleMutation.mutate({ id: u._id, role: e.target.value })}
                className="rounded-lg border border-[#D8D1C5] px-2.5 py-1.5 text-xs"
              >
                <option value="USER">USER</option>
                <option value="MODERATOR">MODERATOR</option>
                <option value="SUPPORT_AGENT">SUPPORT_AGENT</option>
                <option value="ADMIN">ADMIN</option>
              </select>
              {u.accountStatus === 'ACTIVE' ? (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => statusMutation.mutate({ id: u._id, accountStatus: 'SUSPENDED' })}
                >
                  Suspend
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => statusMutation.mutate({ id: u._id, accountStatus: 'ACTIVE' })}
                >
                  Activate
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminListingsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: listings, isLoading } = useQuery({
    queryKey: ['admin-listings'],
    queryFn: async () => (await api.get('/admin/listings')).data?.data?.items || [],
  });

  const modMutation = useMutation({
    mutationFn: async ({ id, status, reason }) =>
      api.patch(`/admin/listings/${id}/moderate`, { status, reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-listings'] });
      toast.success('Listing moderated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading listings moderation queue..." />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Listing Moderation</h1>
      <div className="space-y-3">
        {(listings || []).map((l) => (
          <Card key={l._id} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{l.title}</span>
                <Badge tone={statusBadgeTone(l.status)}>{l.status}</Badge>
              </div>
              <p className="text-xs text-[#525B56]">
                Owner: {l.owner?.fullName} ({l.owner?.email}) · Category: {l.category?.name}
              </p>
              {l.moderationFlag?.reason && (
                <p className="text-xs text-[#945B12]">Flag: {l.moderationFlag.reason}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() =>
                  modMutation.mutate({
                    id: l._id,
                    status: 'PUBLISHED',
                    reason: 'Approved by moderator',
                  })
                }
              >
                Approve
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() =>
                  modMutation.mutate({
                    id: l._id,
                    status: 'REJECTED',
                    reason: 'Pricing or item policy violation',
                  })
                }
              >
                Reject
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminCategoriesPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [minDailyPrice, setMinDailyPrice] = useState(30);
  const [maxDailyPrice, setMaxDailyPrice] = useState(15000);

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data?.data?.categories || [],
  });

  const createMutation = useMutation({
    mutationFn: async (e) => {
      e.preventDefault();
      await api.post('/admin/categories', {
        name,
        pricingConfig: {
          minDailyPrice: Number(minDailyPrice),
          maxDailyPrice: Number(maxDailyPrice),
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setName('');
      toast.success('Category created');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading categories..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Categories &amp; Pricing Rules</h1>

      <Card className="max-w-3xl">
        <form onSubmit={createMutation.mutate} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <Input
            label="New Category Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Min Daily ₹"
            type="number"
            value={minDailyPrice}
            onChange={(e) => setMinDailyPrice(e.target.value)}
          />
          <Input
            label="Max Daily ₹"
            type="number"
            value={maxDailyPrice}
            onChange={(e) => setMaxDailyPrice(e.target.value)}
          />
          <Button type="submit" loading={createMutation.isPending}>
            Add Category
          </Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(categories || []).map((c) => (
          <Card key={c._id} className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="font-semibold">{c.name}</span>
              <Badge tone={c.active ? 'sage' : 'neutral'}>
                {c.active ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <p className="text-xs text-[#525B56]">
              Daily bounds: ₹{c.pricingConfig?.minDailyPrice} – ₹
              {c.pricingConfig?.maxDailyPrice} · Deposit:{' '}
              {c.pricingConfig?.defaultDepositPercent}%
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
