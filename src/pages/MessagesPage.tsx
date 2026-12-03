import React, { useEffect, useState } from 'react';
import { Send, Image as ImageIcon, Ban, Flag, MessageSquare } from 'lucide-react';
import { uploadEarnifyMedia } from '../firebase/storage';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatRelativeTime } from '../utils/format';
import type { ConversationItem, MessageItem, UserProfilePublic } from '../types';

export const MessagesPage: React.FC = () => {
  const { user, language, showToast, refreshState } = useEarnify();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConv, setActiveConv] = useState<ConversationItem | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [directory, setDirectory] = useState<UserProfilePublic[]>([]);
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  const loadConversations = async () => {
    if (!user) return;
    try {
      const [me, pub] = await Promise.all([
        apiRequest('/api/me/state', { requireAuth: true }),
        apiRequest('/api/public/feed'),
      ]);
      setConversations(me.conversations || []);
      setDirectory(
        ((pub.creators || []) as UserProfilePublic[]).filter((p) => p.uid !== user.uid)
      );
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadConversations();
  }, [user]);

  useEffect(() => {
    if (!user || !activeConv) {
      setMessages([]);
      return;
    }
    apiRequest(`/api/messages/${activeConv.id}`, { requireAuth: true })
      .then((res) => {
        setMessages(res.messages || []);
        refreshState();
      })
      .catch(() => {});
  }, [activeConv?.id, user]);

  const startConversation = async (target: UserProfilePublic) => {
    if (!user) return;
    try {
      const res = await apiRequest('/api/messages/start', {
        method: 'POST',
        requireAuth: true,
        body: { targetUid: target.uid },
      });
      setActiveConv(res.conversation);
      loadConversations();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start conversation.', 'error');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeConv) return;
    if (!text.trim() && !imageFile) return;

    setSending(true);
    try {
      let imageUrl = '';
      if (imageFile) {
        try {
          imageUrl = await uploadEarnifyMedia(imageFile, 'messages', user.uid);
        } catch {
          // ignore storage failure
        }
      }
      const res = await apiRequest(`/api/messages/${activeConv.id}`, {
        method: 'POST',
        requireAuth: true,
        body: { text, imageUrl },
      });
      setMessages((prev) => [...prev, res.message]);
      setText('');
      setImageFile(null);
      loadConversations();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleBlock = async () => {
    if (!user || !activeConv) return;
    try {
      const res = await apiRequest(`/api/messages/${activeConv.id}/block`, {
        method: 'POST',
        requireAuth: true,
      });
      setActiveConv(res.conversation);
      showToast('User blocked in this conversation.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Block failed.', 'error');
    }
  };

  const handleReport = async () => {
    if (!user || !activeConv) return;
    try {
      await apiRequest('/api/reports', {
        method: 'POST',
        requireAuth: true,
        body: {
          targetType: 'conversation',
          targetId: activeConv.id,
          reason: 'Reported direct message conversation',
        },
      });
      showToast('Conversation reported to Safety & Moderation.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Report failed.', 'error');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px]">
      <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#E7ECF3] dark:border-slate-800 p-4 space-y-4">
        <h1 className="text-base font-bold">Messages</h1>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-[#64748B]">Active Conversations</p>
          {conversations.length === 0 ? (
            <p className="text-xs text-[#64748B] py-2">No conversations yet.</p>
          ) : (
            conversations.map((conv) => {
              const otherId = conv.participantIds.find((id) => id !== user?.uid) || '';
              const otherName = conv.participantNames?.[otherId] || 'EARNIFY Member';
              const unread = user ? conv.unreadCounts?.[user.uid] || 0 : 0;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setActiveConv(conv)}
                  className={`w-full text-left p-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                    activeConv?.id === conv.id
                      ? 'bg-[#2563EB]/10 text-[#2563EB]'
                      : 'hover:bg-[#F5F7FB] dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{otherName}</p>
                    <p className="text-[11px] text-[#64748B] truncate">{conv.lastMessage}</p>
                  </div>
                  {unread > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#2563EB] text-white text-[10px] font-mono-num">
                      {unread}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="pt-3 border-t border-[#E7ECF3] dark:border-slate-800 space-y-1.5">
          <p className="text-[11px] font-semibold text-[#64748B]">Message a Creator or Member</p>
          <div className="max-h-48 overflow-y-auto space-y-1">
            {directory.map((member) => (
              <button
                key={member.uid}
                type="button"
                onClick={() => startConversation(member)}
                className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#F5F7FB] dark:hover:bg-slate-800 flex items-center gap-2.5"
              >
                <img
                  src={member.photoURL || '/assets/aistudio/images__1__eafe3a32.jpeg'}
                  alt={member.fullName}
                  className="w-7 h-7 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{member.fullName}</p>
                  <p className="text-[10px] text-[#64748B] truncate">@{member.username}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </aside>

      <section className="md:col-span-8 flex flex-col justify-between">
        {!activeConv ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#64748B] space-y-2">
            <MessageSquare className="w-8 h-8" />
            <p className="text-sm font-semibold text-[#172033] dark:text-slate-200">
              Select a conversation
            </p>
            <p className="text-xs max-w-xs">
              Private one-to-one messages are accessible only to conversation participants.
            </p>
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-[#E7ECF3] dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold">
                  {activeConv.participantNames?.[
                    activeConv.participantIds.find((id) => id !== user?.uid) || ''
                  ] || 'Member'}
                </h2>
                <p className="text-[11px] text-[#64748B]">One-to-one private thread</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleBlock}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E7ECF3] dark:border-slate-700 text-xs text-[#64748B] hover:text-[#DC2626] inline-flex items-center gap-1"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Block</span>
                </button>
                <button
                  type="button"
                  onClick={handleReport}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E7ECF3] dark:border-slate-700 text-xs text-[#64748B] hover:text-[#F59E0B] inline-flex items-center gap-1"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report</span>
                </button>
              </div>
            </div>

            <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px]">
              {messages.map((m) => {
                const mine = m.senderId === user?.uid;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 ${
                        mine
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#F5F7FB] dark:bg-slate-800 text-[#172033] dark:text-slate-100'
                      }`}
                    >
                      {m.imageUrl && (
                        <img
                          src={m.imageUrl}
                          alt="Shared attachment"
                          className="max-h-48 rounded-xl object-cover"
                        />
                      )}
                      {m.text && <p>{m.text}</p>}
                    </div>
                    <span className="text-[10px] font-mono-num text-[#64748B] mt-0.5">
                      {formatRelativeTime(m.createdAt, language)}
                    </span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 border-t border-[#E7ECF3] dark:border-slate-800 flex items-center gap-2"
            >
              <label className="p-2 rounded-xl border border-[#E7ECF3] dark:border-slate-700 cursor-pointer text-[#64748B] hover:text-[#2563EB]">
                <ImageIcon className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </label>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={imageFile ? `Attached: ${imageFile.name}` : 'Type a message...'}
                className="flex-1 px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-xs"
              />
              <button
                type="submit"
                disabled={sending}
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
};
