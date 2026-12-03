import React, { useEffect, useState } from 'react';
import { ShieldCheck, ArrowUpRight, AlertCircle, Building2, PlusCircle, Briefcase } from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { bdtToMinor, formatBDT, formatDhakaDate } from '../utils/format';
import { AnalyticsChart } from '../components/AnalyticsChart';
import type { FinancialLedgerEntry, WithdrawalMethod, WithdrawalRequest } from '../types';

export const WalletPage: React.FC = () => {
  const { user, userDoc, wallet, business, language, showToast, refreshState, navigate, openAuthModal } =
    useEarnify();
  const [ledger, setLedger] = useState<FinancialLedgerEntry[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [escrowDeposits, setEscrowDeposits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [method, setMethod] = useState<WithdrawalMethod>('bKash');
  const [accountLabel, setAccountLabel] = useState('');
  const [amountBDT, setAmountBDT] = useState('200');
  const [submitting, setSubmitting] = useState(false);

  // Business Commercial Escrow Deposit state
  const [depositChannel, setDepositChannel] = useState<'bKash Merchant' | 'Nagad Commercial' | 'Bank Escrow'>('bKash Merchant');
  const [depositAmountBDT, setDepositAmountBDT] = useState('500');
  const [depositRef, setDepositRef] = useState('');
  const [depositBizName, setDepositBizName] = useState('');
  const [depositing, setDepositing] = useState(false);

  const loadFinancials = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/me/state', { requireAuth: true });
      setLedger(data.ledger || []);
      setWithdrawals(data.withdrawals || []);
      setEscrowDeposits(data.businessEscrowDeposits || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load wallet records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinancials();
  }, [user]);

  const requestedMinor = bdtToMinor(Number(amountBDT) || 0);
  const feeMinor =
    method === 'Bank Transfer'
      ? 2500
      : Math.round(requestedMinor * 0.015);
  const netMinor = Math.max(0, requestedMinor - feeMinor);

  const handleRequestWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!accountLabel.trim()) {
      showToast('Enter your bKash/Nagad number or Bank Account details.', 'error');
      return;
    }
    if (requestedMinor < 10000) {
      showToast('Minimum withdrawal amount is ৳100.00.', 'error');
      return;
    }
    const availableMinor = wallet?.availableBalanceMinor || 0;
    if (requestedMinor > availableMinor) {
      showToast(
        `Insufficient available balance (${formatBDT(availableMinor, language)}). Complete verified tasks to earn BDT.`,
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/wallet/withdraw', {
        method: 'POST',
        requireAuth: true,
        body: {
          method,
          accountLabel: accountLabel.trim(),
          amountMinor: requestedMinor,
        },
      });
      setAccountLabel('');
      showToast('Withdrawal request submitted for Finance review.', 'success');
      await Promise.all([refreshState(), loadFinancials()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Withdrawal failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDepositEscrow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    const depositMinor = bdtToMinor(Number(depositAmountBDT) || 0);
    if (depositMinor < 10000) {
      showToast('Minimum commercial campaign escrow deposit is ৳100.00.', 'error');
      return;
    }
    if (!depositRef.trim()) {
      showToast('Enter a merchant payment reference or transaction ID.', 'error');
      return;
    }

    setDepositing(true);
    try {
      await apiRequest('/api/business/fund-escrow', {
        method: 'POST',
        requireAuth: true,
        body: {
          amountMinor: depositMinor,
          channel: depositChannel,
          reference: depositRef.trim(),
          businessName: depositBizName.trim() || business?.businessName || `${userDoc?.fullName || 'EARNIFY'} Studio`,
        },
      });
      setDepositRef('');
      showToast('Commercial Business Escrow funded! You can now publish paid task campaigns.', 'success');
      await Promise.all([refreshState(), loadFinancials()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Escrow deposit failed.', 'error');
    } finally {
      setDepositing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">EARNIFY Wallet & Append-Only Ledger</h1>
          <p className="text-xs text-[#64748B]">
            All balances are computed in integer paisa and stored as immutable BDT ledger records.
          </p>
        </div>
        <span className="text-xs text-[#16A34A] font-semibold inline-flex items-center gap-1">
          <ShieldCheck className="w-4 h-4" />
          <span>Idempotent Accounting Active</span>
        </span>
      </div>

      {/* Wallet Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Available Balance</p>
          <p className="text-2xl font-bold font-mono-num text-[#16A34A] mt-1">
            {formatBDT(wallet?.availableBalanceMinor || 0, language)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Pending Review</p>
          <p className="text-2xl font-bold font-mono-num text-[#F59E0B] mt-1">
            {formatBDT(wallet?.pendingBalanceMinor || 0, language)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Total Lifetime Earned</p>
          <p className="text-2xl font-bold font-mono-num mt-1">
            {formatBDT(wallet?.totalEarnedMinor || 0, language)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Total Paid Out</p>
          <p className="text-2xl font-bold font-mono-num text-[#2563EB] mt-1">
            {formatBDT(wallet?.totalWithdrawnMinor || 0, language)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-[#64748B]">Business Escrow</p>
          <p className="text-2xl font-bold font-mono-num text-[#7C3AED] mt-1">
            {formatBDT(business?.escrowBalanceMinor || 0, language)}
          </p>
        </div>
      </div>

      {/* Withdrawal Request & Commercial Business Escrow Deposit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleRequestWithdrawal}
          className="lg:col-span-6 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">Request Withdrawal</h2>
            <span className="text-xs text-[#64748B] font-mono-num">
              Min ৳100.00 · 1–3 business days
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 text-xs text-[#64748B] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
            <span>
              EARNIFY never asks for your bKash/Nagad PIN, password, or OTP. Payouts execute only from verified task/creator earnings.
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['bKash', 'Nagad', 'Bank Transfer'] as WithdrawalMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  method === m
                    ? 'bg-[#2563EB] border-[#2563EB] text-white'
                    : 'bg-[#F5F7FB] dark:bg-slate-800 border-[#E7ECF3] dark:border-slate-700'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[#64748B] mb-1">
                {method === 'Bank Transfer' ? 'Account Name & Number' : `${method} Wallet Number`}
              </label>
              <input
                type="text"
                required
                value={accountLabel}
                onChange={(e) => setAccountLabel(e.target.value)}
                placeholder={method === 'Bank Transfer' ? 'City Bank · 123456...' : '017XXXXXXXX'}
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#64748B] mb-1">Amount (BDT)</label>
              <input
                type="number"
                min={100}
                step="1"
                required
                value={amountBDT}
                onChange={(e) => setAmountBDT(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono-num text-[#64748B]">
            <span>Gateway Fee: {formatBDT(feeMinor, language)}</span>
            <span className="font-bold text-[#172033] dark:text-white">
              Net Payout: {formatBDT(netMinor, language)}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Withdrawal Request'}</span>
            </button>
            {(wallet?.availableBalanceMinor || 0) < 10000 && (
              <button
                type="button"
                onClick={() => navigate('tasks')}
                className="py-2.5 px-3.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
              >
                <Briefcase className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>Earn via Tasks</span>
              </button>
            )}
          </div>
        </form>

        {/* Commercial Business Escrow Deposit */}
        <form
          onSubmit={handleDepositEscrow}
          className="lg:col-span-6 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#7C3AED]" />
              <span>Business Campaign Escrow Deposit</span>
            </h2>
            <span className="text-xs font-mono-num font-bold text-[#7C3AED]">
              {formatBDT(business?.escrowBalanceMinor || 0, language)}
            </span>
          </div>

          <p className="text-xs text-[#64748B]">
            Commercial advertiser escrow only—used exclusively to fund verified digital tasks and pay freelancers. Workers never need to deposit money to earn.
          </p>

          <div className="grid grid-cols-3 gap-2">
            {(['bKash Merchant', 'Nagad Commercial', 'Bank Escrow'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setDepositChannel(ch)}
                className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors ${
                  depositChannel === ch
                    ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                    : 'bg-[#F5F7FB] dark:bg-slate-800 border-[#E7ECF3] dark:border-slate-700'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>

          {!business && (
            <div>
              <label className="block text-[11px] text-[#64748B] mb-1">
                Business / Brand Name
              </label>
              <input
                type="text"
                value={depositBizName}
                onChange={(e) => setDepositBizName(e.target.value)}
                placeholder="e.g. Dhaka Creative Studio"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[#64748B] mb-1">
                Payment Reference / TxID
              </label>
              <input
                type="text"
                required
                value={depositRef}
                onChange={(e) => setDepositRef(e.target.value)}
                placeholder="e.g. BKS8934201"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#64748B] mb-1">
                Escrow Amount (BDT)
              </label>
              <input
                type="number"
                min={100}
                step="1"
                required
                value={depositAmountBDT}
                onChange={(e) => setDepositAmountBDT(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={depositing}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{depositing ? 'Funding...' : 'Deposit to Business Escrow'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('business')}
              className="py-2.5 px-3.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
            >
              Open Business Hub
            </button>
          </div>
        </form>
      </div>

      {/* Analytics Chart */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold">Earnings Source Breakdown (BDT)</h2>
        <AnalyticsChart
          type="bar"
          labels={['Tasks', 'Creator', 'Campaigns', 'Referrals']}
          datasets={[
            {
              label: 'BDT Earned',
              data: [
                (wallet?.taskEarningsMinor || 0) / 100,
                (wallet?.creatorEarningsMinor || 0) / 100,
                (wallet?.campaignEarningsMinor || 0) / 100,
                (wallet?.referralEarningsMinor || 0) / 100,
              ],
              color: '#2563EB',
            },
          ]}
        />
      </section>

      {/* Withdrawal History */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-bold">Withdrawal Requests</h2>
        {withdrawals.length === 0 ? (
          <p className="text-xs text-[#64748B]">No withdrawal requests submitted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[#64748B] border-b border-[#E7ECF3] dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Method</th>
                  <th className="py-2 pr-4">Destination</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2 pr-4 text-right">Net</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Requested (Dhaka)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
                {withdrawals.map((w) => (
                  <tr key={w.id}>
                    <td className="py-2.5 pr-4 font-semibold">{w.method}</td>
                    <td className="py-2.5 pr-4 font-mono-num">{w.accountLabel}</td>
                    <td className="py-2.5 pr-4 text-right font-mono-num">
                      {formatBDT(w.amountMinor, language)}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono-num">
                      {formatBDT(w.netAmountMinor, language)}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">{w.status}</td>
                    <td className="py-2.5 text-[#64748B] font-mono-num">
                      {formatDhakaDate(w.createdAt, language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Business Escrow Deposits History */}
      {escrowDeposits.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold">Business Escrow Deposits</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[#64748B] border-b border-[#E7ECF3] dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Channel</th>
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
                {escrowDeposits.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2.5 pr-4 font-semibold">{d.channel}</td>
                    <td className="py-2.5 pr-4 font-mono-num">{d.reference}</td>
                    <td className="py-2.5 pr-4 text-right font-mono-num font-bold text-[#7C3AED]">
                      {formatBDT(d.amountMinor, language)}
                    </td>
                    <td className="py-2.5 font-mono-num text-[#64748B]">
                      {formatDhakaDate(d.createdAt, language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Immutable Ledger Table */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-bold">Financial Ledger History</h2>
        {loading ? (
          <div className="h-32 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 animate-pulse" />
        ) : ledger.length === 0 ? (
          <p className="text-xs text-[#64748B]">
            Your ledger is empty. Approved task payments, creator revenue shares, and withdrawals appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[#64748B] border-b border-[#E7ECF3] dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Transaction ID</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Description</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
                {ledger.map((row) => (
                  <tr key={row.transactionId}>
                    <td className="py-2.5 pr-4 font-mono-num text-[11px] text-[#64748B]">
                      {row.transactionId.slice(0, 18)}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">{row.type}</td>
                    <td className="py-2.5 pr-4">{row.description}</td>
                    <td
                      className={`py-2.5 pr-4 text-right font-mono-num font-bold ${
                        row.amountMinor >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {formatBDT(row.amountMinor, language)}
                    </td>
                    <td className="py-2.5 pr-4">{row.status}</td>
                    <td className="py-2.5 font-mono-num text-[#64748B]">
                      {formatDhakaDate(row.createdAt, language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
