import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShoppingBag, ShieldCheck, Wallet, Clock } from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatBDT, formatRelativeTime } from '../utils/format';
import { VerifiedBadge } from '../components/VerifiedBadge';

interface StoreOrderItem {
  id: string;
  itemName: string;
  amountMinor: number;
  paymentMethod: string;
  senderNumber?: string;
  reference: string;
  status: string;
  createdAt: string;
}

export const StorePage: React.FC = () => {
  const { user, userDoc, wallet, language, openAuthModal, refreshState, showToast } = useEarnify();
  const isBn = language === 'bn';

  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'bKash' | 'Nagad'>('wallet');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [orders, setOrders] = useState<StoreOrderItem[]>([]);
  const [busy, setBusy] = useState(false);

  const loadOrders = async () => {
    if (!user) return;
    try {
      const data = await apiRequest('/api/me/state', { requireAuth: true });
      setOrders(data.storeOrders || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadOrders();
  }, [user]);

  const BLUE_BADGE_PRICE_MINOR = 9900; // ৳99.00
  const isOwned = Boolean(userDoc?.isVerifiedBadge);
  const hasPendingOrder = orders.some((o) => o.status === 'Pending Verification');

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{ activated: boolean; order: StoreOrderItem }>(
        '/api/store/purchase-blue-badge',
        {
          method: 'POST',
          requireAuth: true,
          body: {
            paymentMethod,
            senderNumber: senderNumber.trim(),
            trxId: trxId.trim(),
          },
        }
      );
      setSenderNumber('');
      setTrxId('');
      await Promise.all([refreshState(), loadOrders()]);
      showToast(
        res.activated
          ? isBn
            ? 'অভিনন্দন! আপনার ব্লু ব্যাজ (৳৯৯.০০) সক্রিয় হয়েছে।'
            : 'Blue Verified Badge (৳99.00) purchased and activated!'
          : isBn
            ? 'ব্লু ব্যাজের পেমেন্ট অর্ডার জমা হয়েছে। যাচাইয়ের পর সক্রিয় হবে।'
            : 'Blue Badge payment order submitted for verification.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Purchase failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{isBn ? 'EARNIFY স্টোর' : 'EARNIFY Store'}</h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {isBn
                ? 'অফিশিয়াল ভেরিফাইড ব্লু ব্যাজ ও প্রোফাইল আপগ্রেড'
                : 'Official verified badges and creator profile upgrades'}
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-[11px] text-[#64748B]">
            {isBn ? 'ওয়ালেট ব্যালেন্স' : 'Available Wallet'}
          </p>
          <p className="text-base font-bold font-mono-num text-[#16A34A]">
            {formatBDT(wallet?.availableBalanceMinor || 0, language)}
          </p>
        </div>
      </section>

      {/* Blue Badge Product Card */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 bg-[#F5F7FB] dark:bg-slate-800/60 flex items-center justify-center p-6 sm:p-8">
          <VerifiedBadge size="xl" />
        </div>

        <div className="md:col-span-7 p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#2563EB]">
                {isBn ? 'ভেরিফাইড ব্যাজ' : 'Official Verification'}
              </p>
              <h2 className="text-2xl font-bold mt-0.5">
                {isBn ? 'ব্লু ব্যাজ (Blue Badge)' : 'Blue Badge'}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-extrabold font-mono-num text-[#2563EB]">
                {formatBDT(BLUE_BADGE_PRICE_MINOR, language)}
              </p>
              <p className="text-[11px] text-[#64748B]">
                {isBn ? '৯৯ টাকা এককালীন' : 'One-time ৳99.00'}
              </p>
            </div>
          </div>

          <ul className="space-y-2 text-xs sm:text-sm text-[#64748B] dark:text-slate-300">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>
                {isBn
                  ? 'আপনার প্রোফাইল, সোশ্যাল পোস্ট এবং ক্রিয়েটর তালিকায় ব্লু ব্যাজ দেখা যাবে'
                  : 'Displays the Blue Badge next to your name on Profile, Posts, and Explore'}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span>
                {isBn
                  ? 'টাস্ক ও ক্যাম্পেইনে ক্লায়েন্ট ও বিজনেসের কাছে বেশি বিশ্বাসযোগ্যতা তৈরি করে'
                  : 'Builds instant authenticity when applying for tasks and brand campaigns'}
              </span>
            </li>
          </ul>

          {isOwned ? (
            <div className="p-4 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/20 flex items-center gap-3 text-sm font-semibold text-[#16A34A]">
              <VerifiedBadge size="lg" />
              <span>
                {isBn
                  ? 'আপনার অ্যাকাউন্টে ব্লু ব্যাজ ইতিমধ্যে সক্রিয় আছে।'
                  : 'Blue Verified Badge is active on your EARNIFY account.'}
              </span>
            </div>
          ) : (
            <form onSubmit={handlePurchase} className="space-y-4 pt-2 border-t border-[#E7ECF3] dark:border-slate-800">
              <div className="grid grid-cols-3 gap-2">
                {(['wallet', 'bKash', 'Nagad'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                      paymentMethod === m
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'border-[#E7ECF3] dark:border-slate-700 hover:bg-[#F5F7FB] dark:hover:bg-slate-800'
                    }`}
                  >
                    {m === 'wallet' ? (isBn ? 'ওয়ালেট ব্যালেন্স' : 'Wallet') : m}
                  </button>
                ))}
              </div>

              {paymentMethod === 'wallet' ? (
                <div className="p-3.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <Wallet className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{isBn ? 'ওয়ালেট থেকে কাটবে:' : 'Wallet debit:'}</span>
                  </span>
                  <span className="font-bold font-mono-num text-[#172033] dark:text-white">
                    {formatBDT(BLUE_BADGE_PRICE_MINOR, language)}
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {paymentMethod} {isBn ? 'নম্বর' : 'Sender Number'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {isBn ? 'ট্রানজেকশন আইডি (TrxID)' : 'Transaction ID (TrxID)'}
                    </label>
                    <input
                      type="text"
                      required
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder="e.g. BGD99BLUE"
                      className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || (paymentMethod !== 'wallet' && hasPendingOrder)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {busy
                  ? isBn
                    ? 'প্রসেসিং হচ্ছে...'
                    : 'Processing...'
                  : paymentMethod === 'wallet'
                    ? isBn
                      ? '৳৯৯.০০ দিয়ে ব্লু ব্যাজ কিনুন'
                      : 'Buy Blue Badge for ৳99.00'
                    : hasPendingOrder
                      ? isBn
                        ? 'আপনার একটি অর্ডার যাচাইয়ের অপেক্ষায় আছে'
                        : 'Pending Verification Order Exists'
                      : isBn
                        ? `৳৯৯.০০ (${paymentMethod}) অর্ডার জমা দিন`
                        : `Submit ৳99.00 ${paymentMethod} Order`}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Store Order History */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">
            {isBn ? 'স্টোর অর্ডার হিস্ট্রি' : 'Store Order History'}
          </h2>
          <span className="text-xs text-[#64748B] font-mono-num">{orders.length}</span>
        </div>
        {orders.length === 0 ? (
          <p className="text-xs text-[#64748B] py-2">
            {isBn ? 'এখনো কোনো স্টোর অর্ডার নেই।' : 'No store orders placed yet.'}
          </p>
        ) : (
          <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800">
            {orders.map((ord) => (
              <div key={ord.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-bold">{ord.itemName}</p>
                  <p className="text-[#64748B] font-mono-num truncate">
                    {ord.paymentMethod} · Ref: {ord.reference} · {formatRelativeTime(ord.createdAt, language)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold font-mono-num">{formatBDT(ord.amountMinor, language)}</p>
                  <p
                    className={`font-semibold inline-flex items-center gap-1 ${
                      ord.status === 'Completed'
                        ? 'text-[#16A34A]'
                        : ord.status === 'Rejected'
                          ? 'text-[#DC2626]'
                          : 'text-[#F59E0B]'
                    }`}
                  >
                    {ord.status === 'Pending Verification' && <Clock className="w-3 h-3" />}
                    <span>{ord.status}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
