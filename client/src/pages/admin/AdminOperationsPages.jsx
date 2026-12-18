import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatInr, formatIstDateTime } from '../../utils/format';
import { Badge, statusBadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { LoadingState } from '../../components/ui/States';

export function AdminBookingsPage() {
  const { data: bookings, isLoading } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: async () => (await api.get('/admin/bookings')).data?.data?.items || [],
  });
  if (isLoading) return <LoadingState message="Loading bookings..." />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">All Platform Bookings</h1>
      <div className="space-y-3">
        {(bookings || []).map((b) => (
          <Card key={b._id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <p className="font-semibold">
                {b.bookingCode} · {b.listing?.title}
              </p>
              <p className="text-xs text-[#525B56]">
                Lender: {b.lender?.fullName} · Borrower: {b.borrower?.fullName} ·{' '}
                {formatInr(b.amounts?.rentalCharge)}
              </p>
            </div>
            <Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminVerificationsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: records, isLoading } = useQuery({
    queryKey: ['admin-verifications'],
    queryFn: async () => (await api.get('/admin/verifications')).data?.data?.items || [],
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, reviewNote }) =>
      api.patch(`/admin/verifications/${id}`, { status, reviewNote }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-verifications'] });
      toast.success('Verification updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading verification requests..." />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Verification Queue</h1>
      <div className="space-y-3">
        {(records || []).map((r) => (
          <Card key={r._id} className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{r.user?.fullName}</span>
                <Badge tone={statusBadgeTone(r.status)}>{r.status}</Badge>
                <Badge>{r.type}</Badge>
              </div>
              <p className="text-xs text-[#525B56]">
                {r.user?.email} · Institution/Ref: {r.metadata?.institutionName || r.reference}
              </p>
              {r.documentUrls?.length > 0 && (
                <div className="flex gap-2 pt-1">
                  {r.documentUrls.map((d, i) => (
                    <a
                      key={i}
                      href={d.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#2F6F5E] underline"
                    >
                      View Document #{i + 1}
                    </a>
                  ))}
                </div>
              )}
            </div>
            {r.status === 'PENDING' && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    reviewMutation.mutate({
                      id: r._id,
                      status: 'APPROVED',
                      reviewNote: 'Verified by moderator',
                    })
                  }
                >
                  Approve
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    reviewMutation.mutate({
                      id: r._id,
                      status: 'RESUBMISSION_REQUIRED',
                      reviewNote: 'Please upload a clearer document',
                    })
                  }
                >
                  Resubmit
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    reviewMutation.mutate({
                      id: r._id,
                      status: 'REJECTED',
                      reviewNote: 'Verification rejected',
                    })
                  }
                >
                  Reject
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminDisputesPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: disputes, isLoading } = useQuery({
    queryKey: ['admin-disputes'],
    queryFn: async () => (await api.get('/admin/disputes')).data?.data?.items || [],
  });

  const resolveMutation = useMutation({
    mutationFn: async ({ id, status, summary }) =>
      api.patch(`/admin/disputes/${id}`, { status, summary }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-disputes'] });
      toast.success('Dispute updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading disputes..." />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dispute Management</h1>
      <div className="space-y-3">
        {(disputes || []).map((d) => (
          <Card key={d._id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold">
                  {d.disputeCode} · {d.category.replace(/_/g, ' ')}
                </span>
                <p className="text-xs text-[#525B56]">
                  Booking: {d.booking?.bookingCode} · Raised by {d.raisedBy?.fullName} against{' '}
                  {d.againstUser?.fullName}
                </p>
              </div>
              <Badge tone={statusBadgeTone(d.status)}>{d.status}</Badge>
            </div>
            <p className="text-sm text-[#3F4742]">{d.description}</p>
            {d.status !== 'RESOLVED' && d.status !== 'CLOSED' && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    resolveMutation.mutate({
                      id: d._id,
                      status: 'RESOLVED',
                      summary: 'Reviewed evidence from both parties and recorded internal support resolution.',
                    })
                  }
                >
                  Mark Resolved
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    resolveMutation.mutate({
                      id: d._id,
                      status: 'UNDER_REVIEW',
                      summary: '',
                    })
                  }
                >
                  Take Under Review
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminSupportPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: tickets, isLoading: l1 } = useQuery({
    queryKey: ['admin-tickets'],
    queryFn: async () => (await api.get('/admin/tickets')).data?.data?.items || [],
  });
  const { data: reports, isLoading: l2 } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: async () => (await api.get('/admin/reports')).data?.data?.items || [],
  });

  const ticketMut = useMutation({
    mutationFn: async ({ id, status }) => api.patch(`/admin/tickets/${id}`, { status, assignedToMe: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] });
      toast.success('Ticket updated');
    },
  });

  const reportMut = useMutation({
    mutationFn: async ({ id, status }) => api.patch(`/admin/reports/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      toast.success('Report updated');
    },
  });

  if (l1 || l2) return <LoadingState message="Loading support & reports..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Support Tickets &amp; User Reports</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h2 className="text-base font-semibold">Support Tickets</h2>
          {(tickets || []).map((t) => (
            <div key={t._id} className="border-t border-[#E4DFD7] pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="font-semibold">{t.ticketCode}: {t.subject}</span>
                <Badge tone={statusBadgeTone(t.status)}>{t.status}</Badge>
              </div>
              <p className="text-xs text-[#525B56]">{t.description}</p>
              {t.status !== 'RESOLVED' && (
                <Button size="sm" onClick={() => ticketMut.mutate({ id: t._id, status: 'RESOLVED' })}>
                  Resolve Ticket
                </Button>
              )}
            </div>
          ))}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold">User &amp; Listing Reports</h2>
          {(reports || []).map((r) => (
            <div key={r._id} className="border-t border-[#E4DFD7] pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="font-semibold">{r.category}</span>
                <Badge tone={statusBadgeTone(r.status)}>{r.status}</Badge>
              </div>
              <p className="text-xs text-[#525B56]">
                Reported: {r.reportedUser?.fullName} · {r.reason}
              </p>
              {r.status === 'OPEN' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => reportMut.mutate({ id: r._id, status: 'ACTION_TAKEN' })}>
                    Action Taken
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => reportMut.mutate({ id: r._id, status: 'DISMISSED' })}>
                    Dismiss
                  </Button>
                </div>
              )}
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function SettingsForm({ settings }) {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    requireIdentityAboveInr: settings?.requireIdentityAboveInr ?? 10000,
    highValueThresholdInr: settings?.highValueThresholdInr ?? 15000,
    pendingRequestExpiryHours: settings?.pendingRequestExpiryHours ?? 48,
  });

  const saveMut = useMutation({
    mutationFn: async (e) => {
      e.preventDefault();
      await api.patch('/admin/settings', {
        requireIdentityAboveInr: Number(form.requireIdentityAboveInr),
        highValueThresholdInr: Number(form.highValueThresholdInr),
        pendingRequestExpiryHours: Number(form.pendingRequestExpiryHours),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      toast.success('Platform settings updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <Card className="max-w-2xl">
      <form onSubmit={saveMut.mutate} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Identity Threshold (₹)"
            type="number"
            value={form.requireIdentityAboveInr}
            onChange={(e) =>
              setForm({ ...form, requireIdentityAboveInr: e.target.value })
            }
          />
          <Input
            label="High-Value Threshold (₹)"
            type="number"
            value={form.highValueThresholdInr}
            onChange={(e) =>
              setForm({ ...form, highValueThresholdInr: e.target.value })
            }
          />
          <Input
            label="Request Expiry (hours)"
            type="number"
            value={form.pendingRequestExpiryHours}
            onChange={(e) =>
              setForm({ ...form, pendingRequestExpiryHours: e.target.value })
            }
          />
        </div>
        <Button type="submit" loading={saveMut.isPending}>
          Save Settings
        </Button>
      </form>
    </Card>
  );
}

export function AdminSettingsPage() {
  const { data: settings, isLoading: l1 } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => (await api.get('/admin/settings')).data?.data?.settings,
  });

  const { data: logsData, isLoading: l2 } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => (await api.get('/admin/audit-logs')).data?.data?.items || [],
  });

  if (l1 || l2) return <LoadingState message="Loading settings & audit logs..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Platform Settings &amp; Audit Logs</h1>

      <SettingsForm key={settings?._id || 'default'} settings={settings} />

      <Card className="space-y-3">
        <h2 className="text-base font-semibold">Recent Administrative Audit Logs</h2>
        <div className="space-y-2 text-xs">
          {(logsData || []).map((log) => (
            <div
              key={log._id}
              className="flex flex-wrap justify-between gap-2 border-t border-[#E4DFD7] pt-2"
            >
              <span>
                <strong>{log.action}</strong> on {log.targetType} ({log.targetId}) by{' '}
                {log.actor?.fullName} ({log.actorRole})
              </span>
              <span className="text-[#6B736E]">{formatIstDateTime(log.createdAt)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
