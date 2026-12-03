import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatRelativeTime } from '../utils/format';
import type { NotificationItem } from '../types';

export const NotificationsPage: React.FC = () => {
  const { user, language, navigate, showToast, refreshState } = useEarnify();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const me = await apiRequest('/api/me/state', { requireAuth: true });
      setItems(me.notifications || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  const markAllRead = async () => {
    const unread = items.filter((i) => !i.isRead);
    if (!unread.length) return;
    try {
      await apiRequest('/api/notifications/read-all', {
        method: 'POST',
        requireAuth: true,
      });
      setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
      await refreshState();
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to mark read.', 'error');
    }
  };

  const markOneRead = async (item: NotificationItem) => {
    if (!item.isRead) {
      await apiRequest(`/api/notifications/${item.id}/read`, {
        method: 'POST',
        requireAuth: true,
      }).catch(() => {});
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isRead: true } : i)));
      refreshState();
    }
    if (item.linkRoute) {
      navigate(item.linkRoute);
    }
  };

  return (
    <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Notifications</h1>
          <p className="text-xs text-[#64748B]">
            Real-time updates on tasks, payments, reactions, comments, and campaigns
          </p>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          className="px-3.5 py-2 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
        >
          <CheckCheck className="w-4 h-4 text-[#2563EB]" />
          <span>Mark All Read</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center space-y-2 text-[#64748B]">
          <Bell className="w-7 h-7 mx-auto" />
          <p className="text-sm font-semibold text-[#172033] dark:text-slate-200">
            All caught up
          </p>
          <p className="text-xs">You have no notifications yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => markOneRead(item)}
              className={`w-full text-left py-3.5 px-3 rounded-xl flex items-start justify-between gap-4 transition-colors ${
                item.isRead
                  ? 'hover:bg-[#F5F7FB] dark:hover:bg-slate-800/60'
                  : 'bg-[#2563EB]/5 hover:bg-[#2563EB]/10'
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs text-[#2563EB] font-semibold">{item.type}</p>
                <p className="text-sm font-bold">{item.title}</p>
                <p className="text-xs text-[#64748B]">{item.body}</p>
              </div>
              <span className="text-[11px] font-mono-num text-[#64748B] shrink-0">
                {formatRelativeTime(item.createdAt, language)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
