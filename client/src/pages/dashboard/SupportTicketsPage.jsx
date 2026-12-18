import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatIstDateTime } from '../../utils/format';
import { Badge, statusBadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { LoadingState } from '../../components/ui/States';

export function SupportTicketsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('BOOKING');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const { data: tickets, isLoading: l1 } = useQuery({
    queryKey: ['my-tickets'],
    queryFn: async () => (await api.get('/support/my-tickets')).data?.data?.tickets || [],
  });

  const { data: disputes, isLoading: l2 } = useQuery({
    queryKey: ['my-disputes'],
    queryFn: async () => (await api.get('/disputes/my-disputes')).data?.data?.disputes || [],
  });

  const createTicketMutation = useMutation({
    mutationFn: async (e) => {
      e.preventDefault();
      await api.post('/support', { category, subject, description });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-tickets'] });
      setSubject('');
      setDescription('');
      toast.success('Support ticket submitted');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (l1 || l2) return <LoadingState message="Loading support & disputes..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Support Tickets &amp; Disputes</h1>
        <p className="text-sm text-[#525B56]">
          Contact Bhopal community support or track active booking disputes.
        </p>
      </div>

      <Card className="space-y-4 max-w-2xl">
        <h2 className="text-base font-semibold">Open a Support Ticket</h2>
        <form onSubmit={createTicketMutation.mutate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="BOOKING">Booking Help</option>
              <option value="VERIFICATION">Verification</option>
              <option value="SAFETY">Safety Concern</option>
              <option value="LISTING">Listing Issue</option>
              <option value="TECHNICAL">Technical</option>
              <option value="OTHER">Other</option>
            </Select>
            <Input
              label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
          </div>
          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
          <Button type="submit" loading={createTicketMutation.isPending}>
            Submit Ticket
          </Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h2 className="text-base font-semibold">My Support Tickets</h2>
          {tickets?.length ? (
            tickets.map((t) => (
              <div key={t._id} className="border-t border-[#E4DFD7] pt-3 space-y-1 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {t.ticketCode}: {t.subject}
                  </span>
                  <Badge tone={statusBadgeTone(t.status)}>{t.status}</Badge>
                </div>
                <p className="text-xs text-[#525B56]">{t.description}</p>
                <p className="text-[11px] text-[#8E9691]">{formatIstDateTime(t.createdAt)}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-[#6B736E]">No support tickets opened.</p>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold">My Rental Disputes</h2>
          {disputes?.length ? (
            disputes.map((d) => (
              <div key={d._id} className="border-t border-[#E4DFD7] pt-3 space-y-1 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {d.disputeCode} ({d.booking?.bookingCode})
                  </span>
                  <Badge tone={statusBadgeTone(d.status)}>{d.status}</Badge>
                </div>
                <p className="text-xs text-[#525B56]">{d.description}</p>
                {d.resolution?.summary && (
                  <p className="text-xs rounded-md bg-[#FAF8F5] p-2 border border-[#E4DFD7]">
                    Resolution: {d.resolution.summary}
                  </p>
                )}
              </div>
            ))
          ) : (
            <p className="text-sm text-[#6B736E]">No active or past disputes.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

