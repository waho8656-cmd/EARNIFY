import React, { useEffect, useState } from 'react';
import { Copy, Gift, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useEarnify } from '../context/EarnifyContext';
import { formatBDT } from '../utils/format';

interface ReferralRecord {
  id: string;
  invitedName: string;
  campaignName: string;
  status: 'Pending Verification' | 'Approved' | 'Flagged';
  rewardMinor: number;
}

export const ReferralsPage: React.FC = () => {
  const { user, userDoc, wallet, language, showToast } = useEarnify();
  const [records, setRecords] = useState<ReferralRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest('/api/me/state', { requireAuth: true })
      .then((data) => {
        setRecords(data.referralRecords || []);
      })
      .catch(() => {});
  }, [user, userDoc?.referralCode]);

  const code = userDoc?.referralCode || 'ERN-USER';
  const shareUrl = `${window.location.origin}/?ref=${code}`;

  const copyText = (value: string, label: string) => {
    navigator.clipboard?.writeText(value);
    showToast(`${label} copied to clipboard.`, 'success');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold">EARNIFY Promotional Referral Program</h1>
            <p className="text-sm text-[#64748B]">
              Invite skilled freelancers and businesses to EARNIFY. Rewards are issued only for verified commercial campaigns—never investment deposits or pyramid chains.
            </p>
          </div>
          <Gift className="w-6 h-6 text-[#7C3AED] shrink-0" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-[#64748B]">Your Unique Referral Code</p>
              <p className="text-lg font-bold font-mono-num">{code}</p>
            </div>
            <button
              type="button"
              onClick={() => copyText(code, 'Referral code')}
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#64748B]">Invite Link</p>
              <p className="text-xs font-mono-num truncate">{shareUrl}</p>
            </div>
            <button
              type="button"
              onClick={() => copyText(shareUrl, 'Referral link')}
              className="px-3 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold shrink-0 inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Invited Users</p>
          <p className="text-2xl font-bold font-mono-num mt-1">{records.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Approved Campaigns</p>
          <p className="text-2xl font-bold font-mono-num mt-1">
            {records.filter((r) => r.status === 'Approved').length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Approved Referral Rewards</p>
          <p className="text-2xl font-bold font-mono-num text-[#16A34A] mt-1">
            {formatBDT(wallet?.referralEarningsMinor || 0, language)}
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Referral Activity</h2>
          <span className="text-xs text-[#16A34A] inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Duplicate Account Protection Enabled</span>
          </span>
        </div>
        {records.length === 0 ? (
          <p className="text-xs text-[#64748B] py-4">
            No referrals recorded yet. When invited users complete a verified promotional campaign, records appear here.
          </p>
        ) : (
          <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
            {records.map((r) => (
              <div key={r.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold">{r.invitedName}</p>
                  <p className="text-[#64748B]">{r.campaignName}</p>
                </div>
                <div className="text-right font-mono-num">
                  <p className="font-bold text-[#16A34A]">{formatBDT(r.rewardMinor, language)}</p>
                  <p className="text-[#64748B]">{r.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
