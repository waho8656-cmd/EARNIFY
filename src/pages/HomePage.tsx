import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  ShieldCheck,
  TrendingUp,
  Users,
  Video,
  Wallet,
  AlertCircle,
} from 'lucide-react';
import { resendVerificationEmail } from '../firebase/auth';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatBDT, formatRelativeTime } from '../utils/format';
import { MediaBox } from '../components/MediaBox';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { LandingPage } from './LandingPage';
import type { FinancialLedgerEntry, NotificationItem, TaskItem, TaskSubmission } from '../types';

export const HomePage: React.FC = () => {
  const {
    user,
    userDoc,
    userProfile,
    wallet,
    t,
    language,
    navigate,
    showToast,
  } = useEarnify();

  const [recommendedTasks, setRecommendedTasks] = useState<TaskItem[]>([]);
  const [recentLedger, setRecentLedger] = useState<FinancialLedgerEntry[]>([]);
  const [recentNotifications, setRecentNotifications] = useState<NotificationItem[]>([]);
  const [submissionsStats, setSubmissionsStats] = useState({
    completed: 0,
    active: 0,
    submitted: 0,
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      if (!user) return;
      try {
        const pub = await apiRequest('/api/public/feed');
        if (active) {
          setRecommendedTasks((pub.tasks || []).slice(0, 6));
        }
      } catch {
        // ignore
      }

      try {
        const me = await apiRequest('/api/me/state', { requireAuth: true });
        if (active) {
          const subs: TaskSubmission[] = me.mySubmissions || [];
          setSubmissionsStats({
            completed: subs.filter((s) => s.status === 'Approved' || s.status === 'Paid').length,
            active: subs.filter((s) => s.status === 'Revision Required').length,
            submitted: subs.filter((s) => s.status === 'Submitted' || s.status === 'Under Review')
              .length,
          });
          setRecentLedger((me.ledger || []).slice(0, 5));
          setRecentNotifications((me.notifications || []).slice(0, 5));
        }
      } catch {
        // ignore
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [user]);

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      showToast('Verification link sent to your email.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send email right now.', 'error');
    }
  };

  if (!user) {
    return <LandingPage />;
  }

  const categories = ['All', 'Graphic Design', 'Video Editing', 'Writing', 'Digital Marketing', 'Website Testing'];
  const filteredTasks =
    selectedCategory === 'All'
      ? recommendedTasks
      : recommendedTasks.filter((item) => item.category === selectedCategory);

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={userDoc?.photoURL || '/assets/aistudio/images__1__eafe3a32.jpeg'}
            alt={userDoc?.fullName || 'User avatar'}
            className="w-14 h-14 rounded-2xl object-cover border border-[#E7ECF3] dark:border-slate-700"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
              <span>@{userDoc?.username || 'member'}</span>
              <span aria-hidden="true">·</span>
              <span>Level: {userDoc?.level || 'Starter'}</span>
              {!user.emailVerified && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#F59E0B] font-medium">Email Unverified</span>
                </>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span>
                {t.dashboard.welcomeBack}, {userDoc?.fullName || user.displayName || 'Creator'}
              </span>
              {userDoc?.isVerifiedBadge && <VerifiedBadge size="md" />}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!user.emailVerified && (
            <button
              type="button"
              onClick={handleResendVerification}
              className="px-3.5 py-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Verify Email</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="px-4 py-2 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
          >
            View Profile
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">{t.dashboard.earningsOverview}</h2>
          <span className="text-xs text-[#64748B]">Verified Ledger · BDT (৳)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-1.5">
            <span className="text-xs text-[#64748B]">{t.dashboard.totalApproved}</span>
            <p className="text-2xl font-bold font-mono-num text-[#172033] dark:text-white">
              {formatBDT(wallet?.totalEarnedMinor || 0, language)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-1.5">
            <span className="text-xs text-[#64748B]">{t.dashboard.availableBalance}</span>
            <p className="text-2xl font-bold font-mono-num text-[#16A34A]">
              {formatBDT(wallet?.availableBalanceMinor || 0, language)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-1.5">
            <span className="text-xs text-[#64748B]">{t.dashboard.pendingEarnings}</span>
            <p className="text-2xl font-bold font-mono-num text-[#F59E0B]">
              {formatBDT(wallet?.pendingBalanceMinor || 0, language)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-1.5">
            <span className="text-xs text-[#64748B]">{t.dashboard.totalPaid}</span>
            <p className="text-2xl font-bold font-mono-num text-[#2563EB]">
              {formatBDT(wallet?.totalWithdrawnMinor || 0, language)}
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold">{t.dashboard.activityOverview}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-1">
            <div>
              <p className="text-xs text-[#64748B]">{t.dashboard.completedTasks}</p>
              <p className="text-xl font-bold font-mono-num mt-1">
                {userProfile?.completedTasksCount ?? submissionsStats.completed}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">{t.dashboard.activeTasks}</p>
              <p className="text-xl font-bold font-mono-num mt-1">{submissionsStats.active}</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">{t.dashboard.submittedTasks}</p>
              <p className="text-xl font-bold font-mono-num mt-1">{submissionsStats.submitted}</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">{t.dashboard.creatorPosts}</p>
              <p className="text-xl font-bold font-mono-num mt-1">
                {userProfile?.postsCount || 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">{t.dashboard.followers}</p>
              <p className="text-xl font-bold font-mono-num mt-1">
                {userProfile?.followersCount || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold">{t.dashboard.quickActions}</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('feed')}
              className="p-3 rounded-xl border border-[#E7ECF3] dark:border-slate-800 hover:border-[#2563EB] text-left space-y-1 transition-colors"
            >
              <FileText className="w-4 h-4 text-[#2563EB]" />
              <p className="text-xs font-semibold">{t.common.createPost}</p>
            </button>
            <button
              type="button"
              onClick={() => navigate('tasks')}
              className="p-3 rounded-xl border border-[#E7ECF3] dark:border-slate-800 hover:border-[#2563EB] text-left space-y-1 transition-colors"
            >
              <Briefcase className="w-4 h-4 text-[#16A34A]" />
              <p className="text-xs font-semibold">{t.common.browseTasks}</p>
            </button>
            <button
              type="button"
              onClick={() => navigate('creator')}
              className="p-3 rounded-xl border border-[#E7ECF3] dark:border-slate-800 hover:border-[#7C3AED] text-left space-y-1 transition-colors"
            >
              <TrendingUp className="w-4 h-4 text-[#7C3AED]" />
              <p className="text-xs font-semibold">{t.common.openStudio}</p>
            </button>
            <button
              type="button"
              onClick={() => navigate('wallet')}
              className="p-3 rounded-xl border border-[#E7ECF3] dark:border-slate-800 hover:border-[#06B6D4] text-left space-y-1 transition-colors"
            >
              <Wallet className="w-4 h-4 text-[#06B6D4]" />
              <p className="text-xs font-semibold">{t.common.viewWallet}</p>
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">{t.dashboard.recentActivities}</h2>
            <button
              type="button"
              onClick={() => navigate('notifications')}
              className="text-xs text-[#2563EB] font-semibold hover:underline"
            >
              View all
            </button>
          </div>
          {recentLedger.length === 0 && recentNotifications.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#64748B]">
              No recent ledger or notification records yet. Complete a task or engage in communities to see real activity here.
            </div>
          ) : (
            <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
              {recentLedger.map((entry) => (
                <div key={entry.transactionId} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{entry.type}</p>
                    <p className="text-[11px] text-[#64748B] truncate">{entry.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold font-mono-num text-[#16A34A]">
                      {formatBDT(entry.amountMinor, language)}
                    </p>
                    <p className="text-[11px] font-mono-num text-[#64748B]">
                      {formatRelativeTime(entry.createdAt, language)}
                    </p>
                  </div>
                </div>
              ))}
              {recentNotifications.map((n) => (
                <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{n.title}</p>
                    <p className="text-[11px] text-[#64748B] line-clamp-1">{n.body}</p>
                  </div>
                  <span className="text-[11px] font-mono-num text-[#64748B] shrink-0">
                    {formatRelativeTime(n.createdAt, language)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold">{t.dashboard.recommendedTasks}</h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 overflow-x-auto max-w-full">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedCategory === cat
                      ? 'bg-white dark:bg-slate-900 text-[#172033] dark:text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#172033] dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-[#E7ECF3] dark:border-slate-800 rounded-xl">
              <Users className="w-7 h-7 text-[#64748B] mx-auto" />
              <p className="text-xs text-[#64748B]">
                No open tasks match this filter yet. Visit Business Hub to publish a verified campaign.
              </p>
              <button
                type="button"
                onClick={() => navigate('tasks')}
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
              >
                Open Task Marketplace
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <span>{task.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.businessName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{task.availableSlots} slots</span>
                    </div>
                    <h3 className="text-sm font-bold truncate">{task.title}</h3>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-bold font-mono-num text-[#16A34A]">
                      {formatBDT(task.paymentPerTaskMinor, language)}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('task-details', task.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="flex items-center gap-2 text-xs text-[#64748B] px-1">
        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
        <span>{t.compliance.realActivityRule}</span>
      </div>
    </div>
  );
};
