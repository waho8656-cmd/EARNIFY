import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BadgeDollarSign,
  CheckCircle2,
  Clock,
  Send,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatBDT, formatRelativeTime } from '../utils/format';
import type {
  FinancialLedgerEntry,
  MonetizationOrder,
  MonetizationPackageTier,
  MonetizationSubscription,
} from '../types';

export const MonetizationPage: React.FC = () => {
  const { user, wallet, language, navigate, openAuthModal, refreshState, showToast } = useEarnify();
  const isBn = language === 'bn';

  const [packages, setPackages] = useState<MonetizationPackageTier[]>([]);
  const [subscriptions, setSubscriptions] = useState<MonetizationSubscription[]>([]);
  const [orders, setOrders] = useState<MonetizationOrder[]>([]);
  const [monoLedger, setMonoLedger] = useState<FinancialLedgerEntry[]>([]);

  const [postContent, setPostContent] = useState('');
  const [publishing, setPublishing] = useState(false);

  const [selectedPkgId, setSelectedPkgId] = useState<MonetizationPackageTier['id']>('mono_50');
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'bKash' | 'Nagad'>('wallet');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [buying, setBuying] = useState(false);

  const loadMonetizationData = async () => {
    try {
      const pub = await apiRequest<{ packages: MonetizationPackageTier[] }>('/api/monetization/packages');
      setPackages(pub.packages || []);
    } catch {
      // ignore
    }
    if (!user) return;
    try {
      const me = await apiRequest('/api/me/state', { requireAuth: true });
      setSubscriptions(me.monetizationSubscriptions || []);
      setOrders(me.monetizationOrders || []);
      setMonoLedger(
        ((me.ledger || []) as FinancialLedgerEntry[]).filter(
          (l) => l.type === 'Creator Monetization' || l.type === 'Package Purchase'
        )
      );
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadMonetizationData();
  }, [user]);

  const activeSub = subscriptions.find(
    (s) => s.status === 'Active' && (s.earnedMinor || 0) < (s.maxReturnMinor || 0)
  );
  const pendingOrder = orders.find((o) => o.status === 'Pending Verification');
  const selectedPkg = packages.find((p) => p.id === selectedPkgId) || packages[0] || null;

  const handleBuyMonetization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    if (!user) {
      openAuthModal('login');
      return;
    }
    setBuying(true);
    try {
      const res = await apiRequest<{ activated: boolean }>('/api/monetization/purchase', {
        method: 'POST',
        requireAuth: true,
        body: {
          packageId: selectedPkg.id,
          paymentMethod,
          senderNumber: senderNumber.trim(),
          trxId: trxId.trim(),
        },
      });
      setSenderNumber('');
      setTrxId('');
      await Promise.all([refreshState(), loadMonetizationData()]);
      showToast(
        res.activated
          ? isBn
            ? 'মনিটাইজেশন সফলভাবে চালু হয়েছে! এখন পোস্ট করলে আয় ওয়ালেটে জমা হবে।'
            : 'Monetization activated! Publish posts now to earn directly into your Wallet.'
          : isBn
            ? 'মনিটাইজেশন পেমেন্ট অর্ডার জমা হয়েছে। যাচাইয়ের পর চালু হবে।'
            : 'Monetization payment submitted for Admin verification.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Purchase failed.', 'error');
    } finally {
      setBuying(false);
    }
  };

  const handlePublishMonetizedPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!activeSub) {
      showToast(
        isBn
          ? 'আয় শুরু করতে প্রথমে নিচ থেকে একটি মনিটাইজেশন প্যাকেজ কিনুন।'
          : 'Please purchase a Monetization package first to earn from posts.',
        'info'
      );
      return;
    }
    const clean = postContent.trim();
    if (!clean) {
      showToast(isBn ? 'পোস্টের জন্য কিছু লিখুন।' : 'Write something for your post.', 'error');
      return;
    }
    setPublishing(true);
    try {
      const res = await apiRequest<{ monetizationRewardMinor?: number }>('/api/posts', {
        method: 'POST',
        requireAuth: true,
        body: {
          type: 'text',
          content: clean,
          mediaUrls: [],
          privacy: 'public',
        },
      });
      setPostContent('');
      await Promise.all([refreshState(), loadMonetizationData()]);
      const earned = res.monetizationRewardMinor || 0;
      showToast(
        earned > 0
          ? isBn
            ? `পোস্ট প্রকাশিত হয়েছে! ${formatBDT(earned, language)} আপনার ওয়ালেটে যোগ হয়েছে।`
            : `Post published! ${formatBDT(earned, language)} credited to your Wallet.`
          : isBn
            ? 'পোস্ট প্রকাশিত হয়েছে।'
            : 'Post published.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to publish post.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const progressPct = activeSub
    ? Math.min(100, Math.round(((activeSub.earnedMinor || 0) / activeSub.maxReturnMinor) * 100))
    : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0">
            <BadgeDollarSign className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">
              {isBn ? 'পোস্ট মনিটাইজেশন' : 'Post Monetization'}
            </h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {isBn
                ? 'আপনার অ্যাকাউন্টে মনিটাইজেশন চালু করে পোস্ট করুন এবং সরাসরি ওয়ালেটে আয় জমা করুন'
                : 'Activate monetization on your account, publish posts, and earn directly into your Wallet'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('wallet')}
          className="px-4 py-2 rounded-xl bg-[#16A34A]/10 text-[#16A34A] text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-center"
        >
          <Wallet className="w-4 h-4" />
          <span className="font-mono-num">{formatBDT(wallet?.availableBalanceMinor || 0, language)}</span>
        </button>
      </section>

      {/* Active Monetization Progress & Post Composer OR Quick Purchase */}
      {activeSub ? (
        <div className="space-y-5">
          <section className="bg-white dark:bg-slate-900 border border-[#16A34A]/30 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#16A34A] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isBn ? 'মনিটাইজেশন সক্রিয় আছে' : 'Monetization Active'}</span>
                </p>
                <h2 className="text-lg font-bold mt-0.5">{activeSub.packageName}</h2>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#64748B]">
                  {isBn ? 'প্রতি পোস্টে ইনকাম' : 'Per Post Reward'}
                </p>
                <p className="text-lg font-extrabold font-mono-num text-[#2563EB]">
                  +{formatBDT(activeSub.rewardPerPostMinor, language)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-num">
                <span>
                  {isBn ? 'অর্জিত আয়:' : 'Earned:'}{' '}
                  <strong className="text-[#16A34A]">
                    {formatBDT(activeSub.earnedMinor, language)}
                  </strong>{' '}
                  / {formatBDT(activeSub.maxReturnMinor, language)}
                </span>
                <span>
                  {activeSub.postsCount}/{activeSub.totalPostsTarget} {isBn ? 'পোস্ট' : 'posts'} (
                  {progressPct}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#F5F7FB] dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#16A34A] rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </section>

          <form
            onSubmit={handlePublishMonetizedPost}
            className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? 'পোস্ট করুন ও আয় পান' : 'Publish Monetized Post'}</span>
              </h2>
              <span className="text-xs font-semibold text-[#16A34A] font-mono-num">
                +{formatBDT(activeSub.rewardPerPostMinor, language)} / {isBn ? 'পোস্ট' : 'post'}
              </span>
            </div>
            <textarea
              rows={3}
              required
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder={
                isBn
                  ? 'আপনার মনিটাইজড পোস্ট লিখুন... প্রকাশ করলেই টাকা ওয়ালেটে জমা হবে।'
                  : 'Write your original post... publishing immediately credits your EARNIFY Wallet.'
              }
              className="w-full p-3.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#64748B]">
                {isBn
                  ? 'সোশ্যাল ফিড থেকে পোস্ট করলেও স্বয়ংক্রিয়ভাবে আপনার ওয়ালেটে আয় যোগ হবে।'
                  : 'Posts published in Social Feed also earn automatically while this package is active.'}
              </p>
              <button
                type="submit"
                disabled={publishing}
                className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {publishing
                    ? isBn
                      ? 'প্রকাশ হচ্ছে...'
                      : 'Publishing...'
                    : isBn
                      ? 'পোস্ট প্রকাশ ও আয় করুন'
                      : 'Publish & Earn'}
                </span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">
                {isBn ? 'আপনার অ্যাকাউন্ট থেকে মনিটাইজেশন কিনুন' : 'Activate Account Monetization'}
              </h2>
              <p className="text-xs text-[#64748B]">
                {isBn
                  ? 'প্যাকেজ কেনার পর প্রতিটি পোস্ট থেকে আয় সরাসরি আপনার ওয়ালেটে জমা হবে।'
                  : 'Choose a Monetization tier below or browse all options in Packages.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('packages')}
              className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1 hover:underline"
            >
              <span>{isBn ? 'সব প্যাকেজ দেখুন' : 'View All Packages'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingOrder && (
            <div className="p-4 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/25 flex items-center gap-3 text-xs">
              <Clock className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>
                {isBn
                  ? `আপনার ${pendingOrder.packageName} অর্ডার (${pendingOrder.reference}) যাচাইয়ের অপেক্ষায় আছে।`
                  : `Your ${pendingOrder.packageName} order (${pendingOrder.reference}) is awaiting verification.`}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {packages.map((pkg) => {
              const selected = selectedPkgId === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`p-4 rounded-2xl border text-left space-y-2 transition-colors ${
                    selected
                      ? 'border-[#2563EB] bg-[#2563EB]/5 ring-2 ring-[#2563EB]/20'
                      : 'border-[#E7ECF3] dark:border-slate-800 hover:bg-[#F5F7FB] dark:hover:bg-slate-800/50'
                  }`}
                >
                  <p className="text-xs font-bold">{isBn ? pkg.nameBn : pkg.nameEn}</p>
                  <p className="text-lg font-extrabold font-mono-num text-[#2563EB]">
                    {formatBDT(pkg.priceMinor, language)}{' '}
                    <span className="text-xs font-normal text-[#64748B]">→</span>{' '}
                    <span className="text-[#16A34A]">{formatBDT(pkg.maxReturnMinor, language)}</span>
                  </p>
                  <p className="text-[11px] font-semibold text-[#16A34A] font-mono-num">
                    {isBn ? 'লাভ:' : 'Profit:'} +{formatBDT(pkg.profitMinor, language)}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedPkg && (
            <form
              onSubmit={handleBuyMonetization}
              className="pt-4 border-t border-[#E7ECF3] dark:border-slate-800 space-y-4 max-w-xl"
            >
              <div className="grid grid-cols-3 gap-2">
                {(['wallet', 'bKash', 'Nagad'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold ${
                      paymentMethod === m
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'border-[#E7ECF3] dark:border-slate-700'
                    }`}
                  >
                    {m === 'wallet' ? (isBn ? 'ওয়ালেট' : 'Wallet') : m}
                  </button>
                ))}
              </div>

              {paymentMethod !== 'wallet' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="tel"
                    required
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder={`${paymentMethod} Number (017...)`}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
                  />
                  <input
                    type="text"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="Transaction ID (TrxID)"
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={buying || (paymentMethod !== 'wallet' && Boolean(pendingOrder))}
                className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white text-xs font-semibold"
              >
                {buying
                  ? isBn
                    ? 'প্রসেসিং...'
                    : 'Processing...'
                  : isBn
                    ? `${formatBDT(selectedPkg.priceMinor, language)} দিয়ে মনিটাইজেশন কিনুন`
                    : `Buy Monetization (${formatBDT(selectedPkg.priceMinor, language)})`}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Monetization Earnings & Package Orders */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-bold">
          {isBn ? 'মনিটাইজেশন আয় ও অর্ডার হিস্ট্রি' : 'Monetization Earnings & Orders'}
        </h2>
        {monoLedger.length === 0 && orders.length === 0 ? (
          <p className="text-xs text-[#64748B]">
            {isBn
              ? 'এখনো কোনো মনিটাইজেশন আয় বা অর্ডার নেই।'
              : 'No monetization earnings or package orders recorded yet.'}
          </p>
        ) : (
          <div className="divide-y divide-[#E7ECF3] dark:divide-slate-800 text-xs">
            {orders.map((ord) => (
              <div key={ord.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold">{ord.packageName}</p>
                  <p className="text-[#64748B] font-mono-num">
                    {ord.paymentMethod} · Ref: {ord.reference} · {formatRelativeTime(ord.createdAt, language)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold font-mono-num">{formatBDT(ord.amountMinor, language)}</p>
                  <p
                    className={`font-semibold ${
                      ord.status === 'Completed'
                        ? 'text-[#16A34A]'
                        : ord.status === 'Rejected'
                          ? 'text-[#DC2626]'
                          : 'text-[#F59E0B]'
                    }`}
                  >
                    {ord.status}
                  </p>
                </div>
              </div>
            ))}
            {monoLedger.map((tx) => (
              <div key={tx.transactionId} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{tx.description}</p>
                  <p className="text-[#64748B] font-mono-num">
                    {tx.type} · {formatRelativeTime(tx.createdAt, language)}
                  </p>
                </div>
                <span
                  className={`font-bold font-mono-num ${
                    tx.amountMinor >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}
                >
                  {tx.amountMinor >= 0 ? '+' : ''}
                  {formatBDT(tx.amountMinor, language)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
