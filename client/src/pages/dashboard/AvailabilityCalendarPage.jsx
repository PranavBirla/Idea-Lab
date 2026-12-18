import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Trash2 } from 'lucide-react';
import { DateTime } from 'luxon';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { IST_ZONE, formatIstDateTime, toIstInputValue } from '../../utils/format';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DateRangePicker } from '../../components/ui/DateRangePicker';
import { Input, Select } from '../../components/ui/Input';
import { EmptyState, LoadingState } from '../../components/ui/States';

export function AvailabilityCalendarPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: myListings, isLoading } = useQuery({
    queryKey: ['my-listings'],
    queryFn: async () => (await api.get('/listings/my-listings')).data?.data?.items || [],
  });

  const [selectedListingId, setSelectedListingId] = useState('');
  const [startVal, setStartVal] = useState(
    toIstInputValue(DateTime.now().setZone(IST_ZONE).plus({ days: 1 }).toJSDate())
  );
  const [endVal, setEndVal] = useState(
    toIstInputValue(DateTime.now().setZone(IST_ZONE).plus({ days: 3 }).toJSDate())
  );
  const [reason, setReason] = useState('Personal use');

  const effectiveListingId = selectedListingId || myListings?.[0]?._id || '';

  const { data: blocks } = useQuery({
    queryKey: ['listing-availability', effectiveListingId],
    queryFn: async () =>
      (await api.get(`/availability/listing/${effectiveListingId}`)).data?.data?.blocks || [],
    enabled: Boolean(effectiveListingId),
  });

  const blockMutation = useMutation({
    mutationFn: async () =>
      api.post(`/availability/listing/${effectiveListingId}/block`, {
        start: startVal,
        end: endVal,
        reason,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listing-availability', effectiveListingId] });
      toast.success('Dates blocked');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const removeMutation = useMutation({
    mutationFn: async (blockId) => api.delete(`/availability/block/${blockId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listing-availability', effectiveListingId] });
      toast.success('Manual block removed');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState message="Loading your listings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Availability Calendar</h1>
        <p className="text-sm text-[#525B56]">
          View confirmed bookings and block personal dates for any of your items.
        </p>
      </div>

      {!myListings?.length ? (
        <EmptyState title="No listings to manage" description="Create a listing first to manage its calendar." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 space-y-4">
            <Select
              label="Select Listing"
              value={effectiveListingId}
              onChange={(e) => setSelectedListingId(e.target.value)}
            >
              {myListings.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.title}
                </option>
              ))}
            </Select>

            <DateRangePicker
              startValue={startVal}
              endValue={endVal}
              onStartChange={setStartVal}
              onEndChange={setEndVal}
              startLabel="Block from (IST)"
              endLabel="Block until (IST)"
            />

            <Input
              label="Reason (optional)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />

            <Button
              className="w-full"
              loading={blockMutation.isPending}
              onClick={() => blockMutation.mutate()}
            >
              Block Selected Dates
            </Button>
          </Card>

          <Card className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#2F6F5E]" />
              <h2 className="text-base font-semibold">Scheduled Blocks &amp; Bookings</h2>
            </div>

            {!blocks?.length ? (
              <p className="text-sm text-[#6B736E]">
                No upcoming blocks or bookings for this listing.
              </p>
            ) : (
              <div className="space-y-2.5">
                {blocks.map((b) => (
                  <div
                    key={b._id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#E4DFD7] p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">
                        {formatIstDateTime(b.start)} → {formatIstDateTime(b.end)}
                      </p>
                      <p className="text-xs text-[#6B736E]">{b.reason || b.type}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={b.type === 'BOOKING' ? 'sage' : 'amber'}>
                        {b.type === 'BOOKING' ? 'Confirmed Booking' : 'Manual Block'}
                      </Badge>
                      {b.type === 'MANUAL_BLOCK' && (
                        <button
                          type="button"
                          onClick={() => removeMutation.mutate(b._id)}
                          className="p-1 text-[#B9382C] hover:bg-[#FDECEC] rounded-md"
                          title="Remove manual block"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
