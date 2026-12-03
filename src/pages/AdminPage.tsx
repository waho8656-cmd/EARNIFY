import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Building2,
  Flag,
  Briefcase,
  Video,
  Wallet,
  Settings,
  Lock,
  LogOut,
  KeyRound,
} from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatBDT } from '../utils/format';
import { AnalyticsChart } from '../components/AnalyticsChart';
import type {
  BusinessRecord,
  PlatformSettingsDoc,
  ReportItem,
  TaskDispute,
  TaskItem,
  UserDocument,
  WithdrawalRequest,
} from '../types';

type AdminTab =
  | 'overview'
  | 'users'
  | 'businesses'
  | 'moderation'
  | 'tasks'
  | 'creators'
  | 'finance'
  | 'settings';

export const AdminPage: React.FC = () => {
  const { isAdmin, adminToken, setAdminToken, language, showToast } = useEarnify();
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsClaim, setNeedsClaim] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [usersList, setUsersList] = useState<UserDocument[]>([]);
  const [businesses, setBusinesses] = useState<BusinessRecord[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [disputes, setDisputes] = useState<TaskDispute[]>([]);
  const [creatorApps, setCreatorApps] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [storeOrders, setStoreOrders] = useState<any[]>([]);
  const [monetizationOrders, setMonetizationOrders] = useState<any[]>([]);
  const [settings, setSettings] = useState<PlatformSettingsDoc>({
    brandName: 'EARNIFY',
    tagline: 'Connect. Create. Work. Earn.',
    taskServiceFeePercent: 10,
    creatorCampaignFeePercent: 12,
    minWithdrawalMinor: 10000,
    bKashFeePercent: 1.5,
    nagadFeePercent: 1.5,
    bankTransferFlatMinor: 2500,
    creatorEligibilityMinPosts: 1,
    creatorEligibilityMinFollowers: 0,
    maintenanceMode: false,
  });

  const checkAdminStatus = async () => {
    setStatusLoading(true);
    try {
      const status = await apiRequest('/api/admin/status');
      setNeedsClaim(Boolean(status.needsClaim));
    } catch {
      // ignore
    } finally {
      setStatusLoading(false);
    }
  };

  const loadAdminData = async (tokenOverride?: string) => {
    const activeToken = tokenOverride ?? adminToken;
    if (!isAdmin && !activeToken) return;
    try {
      const data = await apiRequest('/api/admin/overview', {
        adminToken: activeToken,
      });
      setUsersList(data.users || []);
      setBusinesses(data.businesses || []);
      setReports(data.reports || []);
      setTasks(data.tasks || []);
      setDisputes(data.disputes || []);
      setCreatorApps(data.creatorApps || []);
      setWithdrawals(data.withdrawals || []);
      setStoreOrders(data.storeOrders || []);
      setMonetizationOrders(data.monetizationOrders || []);
      if (data.settings) setSettings(data.settings);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin console.', 'error');
    }
  };

  useEffect(() => {
    checkAdminStatus();
  }, []);

  useEffect(() => {
    if (isAdmin || adminToken) {
      loadAdminData();
    }
  }, [isAdmin, adminToken]);

  const handleClaimPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.length < 8) {
      showToast('Admin password must be at least 8 characters long.', 'error');
      return;
    }
    if (passcodeInput !== confirmPasscode) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string }>('/api/admin/claim', {
        method: 'POST',
        body: { passcode: passcodeInput },
      });
      setAdminToken(res.token);
      setNeedsClaim(false);
      setPasscodeInput('');
      setConfirmPasscode('');
      showToast('Admin Panel password set and console unlocked.', 'success');
      await loadAdminData(res.token);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Setup failed.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token: string }>('/api/admin/login', {
        method: 'POST',
        body: { passcode: passcodeInput },
      });
      setAdminToken(res.token);
      setPasscodeInput('');
      showToast('Admin Panel unlocked.', 'success');
      await loadAdminData(res.token);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid Admin Panel password.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  if (statusLoading) {
    return <div className="h-64 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />;
  }

  if (!isAdmin && !adminToken) {
    return (
      <div className="max-w-md mx-auto bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">
              {needsClaim ? 'Create Admin Panel Password' : 'EARNIFY Admin Panel Unlock'}
            </h1>
            <p className="text-xs text-[#64748B]">
              {needsClaim
                ? 'First-time setup: choose your private Admin Password (min 8 chars) to protect operations.'
                : 'Enter your Admin Panel password to access Users, Finance, Businesses, and Settings.'}
            </p>
          </div>
        </div>

        {needsClaim ? (
          <form onSubmit={handleClaimPasscode} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">New Admin Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Confirm Admin Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Re-enter admin password"
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold"
            >
              {authBusy ? 'Saving...' : 'Set Password & Open Admin Panel'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminLogin} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Admin Password</label>
              <input
                type="password"
                required
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter your Admin Panel password"
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{authBusy ? 'Verifying...' : 'Unlock Admin Panel'}</span>
            </button>
          </form>
        )}
      </div>
    );
  }

  const grossCampaignVolumeMinor = tasks.reduce((s, t) => s + (t.totalBudgetMinor || 0), 0);
  const platformServiceFeesMinor = tasks.reduce((s, t) => s + (t.platformFeeMinor || 0), 0);
  const pendingWithdrawalsCount = withdrawals.filter((w) => w.status === 'Requested').length;

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'overview', label: 'Overview', icon: ShieldCheck },
      { id: 'users', label: 'Users', icon: Users },
      { id: 'businesses', label: 'Businesses', icon: Building2 },
      { id: 'moderation', label: 'Moderation', icon: Flag },
      { id: 'tasks', label: 'Tasks & Disputes', icon: Briefcase },
      { id: 'creators', label: 'Creators', icon: Video },
      { id: 'finance', label: 'Finance & Revenue', icon: Wallet },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold">EARNIFY Admin Control Panel</h1>
            <p className="text-xs text-[#64748B]">
              Project: earnging-dbefb · Audited Operations Console
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#16A34A]">Verified Admin Session</span>
            {adminToken && (
              <button
                type="button"
                onClick={() => {
                  setAdminToken(null);
                  showToast('Admin Panel locked.', 'info');
                }}
                className="px-3 py-1.5 rounded-lg border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Lock</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  tab === item.id
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F5F7FB] dark:bg-slate-800 text-[#64748B] hover:text-[#172033] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-[#64748B]">Total Users</p>
              <p className="text-2xl font-bold font-mono-num mt-1">{usersList.length}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-[#64748B]">Registered Businesses</p>
              <p className="text-2xl font-bold font-mono-num mt-1">{businesses.length}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-[#64748B]">Pending Withdrawals</p>
              <p className="text-2xl font-bold font-mono-num text-[#F59E0B] mt-1">
                {pendingWithdrawalsCount}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-[#64748B]">Realized Platform Service Fees</p>
              <p className="text-2xl font-bold font-mono-num text-[#16A34A] mt-1">
                {formatBDT(platformServiceFeesMinor, language)}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold">Gross Campaign Volume vs. Platform Service Revenue</h2>
            <AnalyticsChart
              type="bar"
              labels={['Gross Campaign Escrow', 'Platform Service Fees']}
              datasets={[
                {
                  label: 'BDT',
                  data: [grossCampaignVolumeMinor / 100, platformServiceFeesMinor / 100],
                  color: '#2563EB',
                },
              ]}
            />
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[#64748B] border-b border-[#E7ECF3] dark:border-slate-800">
              <tr>
                <th className="py-2 pr-4">User</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
              {usersList.map((u) => (
                <tr key={u.uid}>
                  <td className="py-2.5 pr-4 font-semibold">
                    {u.fullName} (@{u.username})
                  </td>
                  <td className="py-2.5 pr-4">{u.email}</td>
                  <td className="py-2.5 pr-4">{u.role}</td>
                  <td className="py-2.5 pr-4">{u.accountStatus}</td>
                  <td className="py-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const nextStatus = u.accountStatus === 'suspended' ? 'active' : 'suspended';
                        await apiRequest(`/api/admin/users/${u.uid}/status`, {
                          method: 'POST',
                          adminToken,
                          body: { accountStatus: nextStatus },
                        });
                        showToast(`User ${nextStatus}`, 'info');
                        loadAdminData();
                      }}
                      className="px-2.5 py-1 rounded-lg border border-[#E7ECF3] dark:border-slate-700 font-semibold"
                    >
                      {u.accountStatus === 'suspended' ? 'Restore' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'businesses' && (
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
          {businesses.length === 0 ? (
            <p className="text-xs text-[#64748B]">No registered businesses yet.</p>
          ) : (
            businesses.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-xl border border-[#E7ECF3] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold">{b.businessName}</p>
                  <p className="text-xs text-[#64748B]">
                    {b.industry} · {b.district} · Status: {b.verificationStatus} · Escrow:{' '}
                    <span className="font-mono-num font-semibold">
                      {formatBDT(b.escrowBalanceMinor || 0, language)}
                    </span>
                  </p>
                </div>
                {b.verificationStatus !== 'Verified' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/businesses/${b.id}/verify`, {
                        method: 'POST',
                        adminToken,
                      });
                      showToast('Business verified.', 'success');
                      loadAdminData();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold"
                  >
                    Verify Business
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'moderation' && (
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold">
            Content Reports (<span className="font-mono-num">{reports.length}</span>)
          </h2>
          {reports.length === 0 ? (
            <p className="text-xs text-[#64748B]">No open moderation reports.</p>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="p-3.5 rounded-xl border border-[#E7ECF3] dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold">
                    {rep.targetType} · <span className="font-mono-num">{rep.targetId}</span>
                  </p>
                  <p className="text-[#64748B]">{rep.reason} · Status: {rep.status}</p>
                </div>
                {rep.status === 'Open' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/reports/${rep.id}/action`, {
                        method: 'POST',
                        adminToken,
                      });
                      showToast('Moderation action logged.', 'info');
                      loadAdminData();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white font-semibold"
                  >
                    Hide Content
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'tasks' && (
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold">
            Task Disputes (<span className="font-mono-num">{disputes.length}</span>)
          </h2>
          {disputes.length === 0 ? (
            <p className="text-xs text-[#64748B]">No active disputes.</p>
          ) : (
            disputes.map((d) => (
              <div
                key={d.id}
                className="p-4 rounded-xl border border-[#E7ECF3] dark:border-slate-800 space-y-2 text-xs"
              >
                <p className="font-bold">
                  {d.workerName} · {d.reason} ({d.status})
                </p>
                <p className="text-[#64748B]">{d.details}</p>
                {d.status === 'Open' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/disputes/${d.id}/resolve`, {
                          method: 'POST',
                          adminToken,
                          body: { winner: 'worker' },
                        });
                        showToast('Dispute resolved in favor of worker.', 'success');
                        loadAdminData();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white font-semibold"
                    >
                      Resolve Worker
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/disputes/${d.id}/resolve`, {
                          method: 'POST',
                          adminToken,
                          body: { winner: 'business' },
                        });
                        showToast('Dispute resolved in favor of business.', 'info');
                        loadAdminData();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#E7ECF3] dark:border-slate-700 font-semibold"
                    >
                      Resolve Business
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'creators' && (
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold">Creator Monetization Applications</h2>
          {creatorApps.length === 0 ? (
            <p className="text-xs text-[#64748B]">No creator applications pending.</p>
          ) : (
            creatorApps.map((app) => (
              <div
                key={app.id}
                className="p-4 rounded-xl border border-[#E7ECF3] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold">
                    {app.fullName} (@{app.username}) · {app.niche}
                  </p>
                  <p className="text-[#64748B]">
                    Posts: <span className="font-mono-num">{app.originalPostsCount}</span> · Status:{' '}
                    {app.status}
                  </p>
                </div>
                {app.status === 'Pending Review' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/creators/${app.uid}/approve`, {
                        method: 'POST',
                        adminToken,
                      });
                      showToast('Creator monetization approved.', 'success');
                      loadAdminData();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white font-semibold"
                  >
                    Approve Creator
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'finance' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold">Withdrawal Verification Queue</h2>
            {withdrawals.length === 0 ? (
              <p className="text-xs text-[#64748B]">No withdrawal requests.</p>
            ) : (
              <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
                {withdrawals.map((w) => (
                  <div
                    key={w.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold">
                        {w.userName} · {w.method} (<span className="font-mono-num">{w.accountLabel}</span>)
                      </p>
                      <p className="text-[#64748B] font-mono-num">
                        Gross: {formatBDT(w.amountMinor, language)} · Net:{' '}
                        {formatBDT(w.netAmountMinor, language)} · Status: {w.status}
                      </p>
                    </div>
                    {w.status === 'Requested' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/withdrawals/${w.id}/settle`, {
                              method: 'POST',
                              adminToken,
                              body: { action: 'paid' },
                            });
                            showToast('Withdrawal verified & marked Paid.', 'success');
                            loadAdminData();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white font-semibold"
                        >
                          Confirm Paid
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/withdrawals/${w.id}/settle`, {
                              method: 'POST',
                              adminToken,
                              body: { action: 'reject' },
                            });
                            showToast('Withdrawal rejected & funds restored to available balance.', 'info');
                            loadAdminData();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#DC2626]/10 text-[#DC2626] font-semibold"
                        >
                          Reject & Refund
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold">
              Blue Badge Store Orders (<span className="font-mono-num">{storeOrders.length}</span>)
            </h2>
            {storeOrders.length === 0 ? (
              <p className="text-xs text-[#64748B]">No Blue Badge orders yet.</p>
            ) : (
              <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
                {storeOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold">
                        {ord.userName} (@{ord.username}) · {ord.itemName}
                      </p>
                      <p className="text-[#64748B] font-mono-num">
                        {ord.paymentMethod}
                        {ord.senderNumber ? ` · ${ord.senderNumber}` : ''} · Ref: {ord.reference} ·{' '}
                        {formatBDT(ord.amountMinor || 9900, language)} · Status: {ord.status}
                      </p>
                    </div>
                    {ord.status === 'Pending Verification' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/store-orders/${ord.id}/review`, {
                              method: 'POST',
                              adminToken,
                              body: { action: 'approve' },
                            });
                            showToast('Blue Badge approved and activated for user.', 'success');
                            loadAdminData();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-semibold"
                        >
                          Approve Badge
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/store-orders/${ord.id}/review`, {
                              method: 'POST',
                              adminToken,
                              body: { action: 'reject' },
                            });
                            showToast('Blue Badge order rejected.', 'info');
                            loadAdminData();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#DC2626]/10 text-[#DC2626] font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold">
              Monetization Package Orders (
              <span className="font-mono-num">{monetizationOrders.length}</span>)
            </h2>
            {monetizationOrders.length === 0 ? (
              <p className="text-xs text-[#64748B]">No monetization package orders yet.</p>
            ) : (
              <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
                {monetizationOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold">
                        {ord.userName} (@{ord.username}) · {ord.packageName}
                      </p>
                      <p className="text-[#64748B] font-mono-num">
                        {ord.paymentMethod}
                        {ord.senderNumber ? ` · ${ord.senderNumber}` : ''} · Ref: {ord.reference} ·{' '}
                        {formatBDT(ord.amountMinor || 0, language)} · Status: {ord.status}
                      </p>
                    </div>
                    {ord.status === 'Pending Verification' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/monetization-orders/${ord.id}/review`, {
                              method: 'POST',
                              adminToken,
                              body: { action: 'approve' },
                            });
                            showToast('Monetization package approved and activated.', 'success');
                            loadAdminData();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-semibold"
                        >
                          Approve Package
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/monetization-orders/${ord.id}/review`, {
                              method: 'POST',
                              adminToken,
                              body: { action: 'reject' },
                            });
                            showToast('Monetization package order rejected.', 'info');
                            loadAdminData();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#DC2626]/10 text-[#DC2626] font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/api/admin/settings', {
              method: 'POST',
              adminToken,
              body: settings,
            });
            showToast('Platform settings saved.', 'success');
          }}
          className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4 max-w-xl"
        >
          <h2 className="text-base font-bold">Platform Commission & Policy Settings</h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[#64748B] mb-1">Task Marketplace Fee (%)</label>
              <input
                type="number"
                value={settings.taskServiceFeePercent}
                onChange={(e) =>
                  setSettings({ ...settings, taskServiceFeePercent: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[#64748B] mb-1">Min Withdrawal (Paisa)</label>
              <input
                type="number"
                value={settings.minWithdrawalMinor}
                onChange={(e) =>
                  setSettings({ ...settings, minWithdrawalMinor: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 font-mono-num"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
          >
            Save Platform Settings
          </button>
        </form>
      )}
    </div>
  );
};
