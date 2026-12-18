import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import { Ban, Send } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatIstDateTime } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, LoadingState } from '../../components/ui/States';

export function MessagesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeId = searchParams.get('conversation') || '';
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const { data: conversations, isLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => (await api.get('/messaging/conversations')).data?.data?.conversations || [],
  });

  useEffect(() => {
    if (conversations?.length && !activeId) {
      setSearchParams({ conversation: conversations[0]._id }, { replace: true });
    }
  }, [conversations, activeId, setSearchParams]);

  const { data: threadData } = useQuery({
    queryKey: ['conversation-messages', activeId],
    queryFn: async () => (await api.get(`/messaging/conversations/${activeId}/messages`)).data?.data,
    enabled: Boolean(activeId),
  });

  useEffect(() => {
    if (!user) return;
    const socket = io('/', { withCredentials: true });
    if (activeId) socket.emit('conversation:join', activeId);

    socket.on('message:new', () => {
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', activeId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    });

    return () => {
      if (activeId) socket.emit('conversation:leave', activeId);
      socket.disconnect();
    };
  }, [user, activeId, queryClient]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !activeId) return;
    setSending(true);
    try {
      await api.post(`/messaging/conversations/${activeId}/messages`, {
        content: draft.trim(),
      });
      setDraft('');
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', activeId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleToggleBlock = async () => {
    if (!activeId) return;
    try {
      const { data } = await api.post(`/messaging/conversations/${activeId}/block`);
      toast.info(data?.message || 'Updated');
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', activeId] });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (isLoading) return <LoadingState message="Loading conversations..." />;

  const myId = String(user?.id || user?._id);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Messages</h1>
        <p className="text-sm text-[#525B56]">
          Coordinate pickup times and return handovers directly with booking participants.
        </p>
      </div>

      {!conversations?.length ? (
        <EmptyState
          title="No conversations yet"
          description="Conversations are created automatically when you request or receive a booking."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[480px]">
          <Card className="md:col-span-4 p-2 space-y-1 overflow-y-auto max-h-[540px]">
            {conversations.map((conv) => {
              const other = conv.participants?.find((p) => String(p._id) !== myId);
              const isSelected = conv._id === activeId;
              return (
                <button
                  key={conv._id}
                  type="button"
                  onClick={() => setSearchParams({ conversation: conv._id })}
                  className={`w-full text-left rounded-lg p-3 transition-colors ${
                    isSelected ? 'bg-[#E9F2EE]' : 'hover:bg-[#FAF8F5]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">
                      {other?.fullName || 'Member'}
                    </span>
                    {conv.unreadCount > 0 && (
                      <span className="rounded-full bg-[#C45D3E] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#2F6F5E] truncate">
                    {conv.listing?.title} ({conv.booking?.bookingCode})
                  </p>
                  <p className="text-xs text-[#6B736E] truncate mt-0.5">
                    {conv.lastMessagePreview}
                  </p>
                </button>
              );
            })}
          </Card>

          <Card className="md:col-span-8 flex flex-col p-0 overflow-hidden max-h-[540px]">
            <div className="border-b border-[#E4DFD7] px-4 py-3 flex items-center justify-between bg-[#FAF8F5]">
              <span className="text-sm font-semibold">Booking Conversation</span>
              <Button variant="ghost" size="sm" onClick={handleToggleBlock}>
                <Ban className="h-3.5 w-3.5 text-[#B9382C]" />
                {threadData?.conversation?.blockedBy?.length ? 'Unblock' : 'Block'}
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(threadData?.messages || []).map((m) => {
                const mine = String(m.sender?._id) === myId;
                return (
                  <div
                    key={m._id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-xl px-3.5 py-2 text-sm ${
                        mine
                          ? 'bg-[#2F6F5E] text-white'
                          : 'bg-[#F3EFE8] text-[#1F2421]'
                      }`}
                    >
                      <p>{m.content}</p>
                    </div>
                    <span className="text-[10px] text-[#8E9691] mt-1">
                      {formatIstDateTime(m.createdAt, 'dd LLL, hh:mm a')}
                    </span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="border-t border-[#E4DFD7] p-3 flex gap-2 bg-white"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 rounded-lg border border-[#D8D1C5] px-3 py-2 text-sm focus:outline-none focus:border-[#2F6F5E]"
              />
              <Button type="submit" loading={sending}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

