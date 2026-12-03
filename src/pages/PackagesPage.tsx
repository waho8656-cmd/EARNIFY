import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BadgeDollarSign,
  Briefcase,
  CheckCircle2,
  Clock,
  Crown,
  Gem,
  Layers,
  Package,
  ShoppingBag,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { apiRequest } from '../services/api';
import { formatBDT } from '../utils/format';
import type {
  MonetizationOrder,
  MonetizationPackageTier,
  MonetizationSubscription,
} from '../types';

type PackageCategory = 'monetization' | 'jobs' | 'premium-jobs' | 'prime-jobs' | 'more';

const DEFAULT_MONO_PACKAGES: MonetizationPackageTier[] = [
  {
    id: 'mono_50',
    nameEn: 'Starter Monetization (৳50 → ৳75)',
    nameBn: 'স্টার্টার মনিটাইজেশন (৳৫০ → ৳৭৫)',
    priceMinor: 5000,
    maxReturnMinor: 7500,
    profitMinor: 2500,
    rewardPerPostMinor: 1500,
    totalPostsTarget: 5,
  },
  {
    id: 'mono_100',
    nameEn: 'Growth Monetization (৳100 → ৳150)',
    nameBn: 'গ্রোথ মনিটাইজেশন (৳১০০ → ৳১৫০)',
    priceMinor: 10000,
    maxReturnMinor: 15000,
    profitMinor: 5000,
    rewardPerPostMinor: 2500,
    totalPostsTarget: 6,
  },
  {
    id: 'mono_200',
    nameEn: 'Pro Monetization (৳200 → ৳275)',
    nameBn: 'প্রো মনিটাইজেশন (৳২০০ → ৳২৭৫)',
    priceMinor: 20000,
    maxReturnMinor: 27500,
    profitMinor: 7500,
    rewardPerPostMinor: 2500,
    totalPostsTarget: 11,
  },
];

export const PackagesPage: React.FC = () => {
  const { user, wallet, language, navigate, openAuthModal, refreshState, showToast } = useEarnify();
  const isBn = language === 'bn';

  const [category, setCategory] = useState<PackageCategory>('monetization');
  const [packages, setPackages] = useState<MonetizationPackageTier[]>(DEFAULT_MONO_PACKAGES);
  const [subscriptions, setSubscriptions] = useState<MonetizationSubscription[]>([]);
  const [orders, setOrders] = useState<MonetizationOrder[]>([]);
  const [selectedPkgId, setSelectedPkgId] = useState<MonetizationPackageTier['id'] | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'bKash' | 'Nagad'>('wallet');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    try {
      const pub = await apiRequest<{ packages: MonetizationPackageTier[] }>('/api/monetization/packages');
      if (pub.packages?.length) setPackages(pub.packages);
    } catch {
      // fallback to defaults
    }
    if (!user) return;
    try {
      const me = await apiRequest('/api/me/state', { requireAuth: true });
      setSubscriptions(me.monetizationSubscriptions || []);
      setOrders(me.monetizationOrders || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const activeSub = subscriptions.find(
    (s) => s.status === 'Active' && (s.earnedMinor || 0) < (s.maxReturnMinor || 0)
  );
  const pendingOrder = orders.find((o) => o.status === 'Pending Verification');
  const selectedPkg = packages.find((p) => p.id === selectedPkgId) || null;

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    if (!user) {
      openAuthModal('login');
      return;
    }
    setBusy(true);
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
      setSelectedPkgId(null);
      await Promise.all([refreshState(), loadData()]);
      showToast(
        res.activated
          ? isBn
            ? `${selectedPkg.nameBn} চালু হয়েছে! এখন পোস্ট করে আয় করুন।`
            : `${selectedPkg.nameEn} activated! Publish posts to earn.`
          : isBn
            ? 'প্যাকেজ অর্ডার জমা হয়েছে। যাচাইয়ের পর সক্রিয় হবে।'
            : 'Package order submitted for verification.',
        'success'
      );
      if (res.activated) {
        navigate('monetization');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to purchase package.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const categories: {
    id: PackageCategory;
    labelEn: string;
    labelBn: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'monetization', labelEn: 'Monetization Package', labelBn: 'মনিটাইজেশন প্যাকেজ', icon: BadgeDollarSign },
    { id: 'jobs', labelEn: 'Jobs Package', labelBn: 'জবস প্যাকেজ', icon: Briefcase },
    { id: 'premium-jobs', labelEn: 'Premium Jobs Package', labelBn: 'প্রিমিয়াম জবস প্যাকেজ', icon: Crown },
    { id: 'prime-jobs', labelEn: 'Prime Jobs Package', labelBn: 'প্রাইম জবস প্যাকেজ', icon: Gem },
    { id: 'more', labelEn: 'More Packages', labelBn: 'আরও প্যাকেজ', icon: Layers },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{isBn ? 'EARNIFY প্যাকেজেস' : 'EARNIFY Packages'}</h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {isBn
                ? 'মনিটাইজেশন, জবস, প্রিমিয়াম জবস ও প্রাইম প্যাকেজ বেছে নিন'
                : 'Monetization, Jobs, Premium Jobs, Prime Jobs & Creator upgrades'}
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-[11px] text-[#64748B]">{isBn ? 'ওয়ালেট ব্যালেন্স' : 'Available Wallet'}</p>
          <p className="text-base font-bold font-mono-num text-[#16A34A]">
            {formatBDT(wallet?.availableBalanceMinor || 0, language)}
          </p>
        </div>
      </section>

      {/* Package Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                active
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 text-[#64748B] dark:text-slate-300 hover:text-[#172033] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isBn ? cat.labelBn : cat.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Monetization Packages Section */}
      {category === 'monetization' && (
        <div className="space-y-5">
          {activeSub && (
            <div className="bg-[#16A34A]/10 border border-[#16A34A]/20 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#16A34A] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isBn ? 'আপনার মনিটাইজেশন প্যাকেজ চালু আছে' : 'Active Monetization Package'}</span>
                </p>
                <p className="text-sm font-bold">{activeSub.packageName}</p>
                <p className="text-xs text-[#64748B] font-mono-num">
                  {isBn ? 'আয় হয়েছে:' : 'Earned:'} {formatBDT(activeSub.earnedMinor, language)} /{' '}
                  {formatBDT(activeSub.maxReturnMinor, language)} ({activeSub.postsCount}/
                  {activeSub.totalPostsTarget} {isBn ? 'পোস্ট' : 'posts'})
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('monetization')}
                className="px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center"
              >
                <span>{isBn ? 'পোস্ট করে আয় করুন' : 'Post & Earn Now'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {pendingOrder && (
            <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/25 rounded-2xl p-4 flex items-center gap-3 text-xs text-[#172033] dark:text-slate-100">
              <Clock className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>
                {isBn
                  ? `আপনার ${pendingOrder.packageName} অর্ডার (${pendingOrder.reference}) যাচাইয়ের অপেক্ষায় আছে।`
                  : `Your ${pendingOrder.packageName} order (${pendingOrder.reference}) is pending verification.`}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {packages.map((pkg, idx) => {
              const isSelected = selectedPkgId === pkg.id;
              const isPopular = idx === 1;
              return (
                <div
                  key={pkg.id}
                  className={`bg-white dark:bg-slate-900 rounded-2xl p-5 flex flex-col justify-between gap-5 border transition-colors ${
                    isSelected
                      ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20'
                      : isPopular
                        ? 'border-[#2563EB]/40'
                        : 'border-[#E7ECF3] dark:border-slate-800'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#2563EB]">
                          {isBn ? 'মনিটাইজেশন প্যাকেজ' : 'Monetization Tier'}
                        </p>
                        <h2 className="text-base font-bold mt-0.5">
                          {isBn ? pkg.nameBn : pkg.nameEn}
                        </h2>
                      </div>
                      {isPopular && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#2563EB]/10 text-[#2563EB] text-[11px] font-semibold shrink-0">
                          {isBn ? 'জনপ্রিয়' : 'Popular'}
                        </span>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800/70 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">{isBn ? 'প্যাকেজ মূল্য:' : 'Package Price:'}</span>
                        <span className="font-bold font-mono-num text-sm">
                          {formatBDT(pkg.priceMinor, language)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">{isBn ? 'মোট ইনকাম হবে:' : 'Total Income:'}</span>
                        <span className="font-bold font-mono-num text-sm text-[#2563EB]">
                          {formatBDT(pkg.maxReturnMinor, language)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1.5 border-t border-[#E7ECF3] dark:border-slate-700">
                        <span className="font-semibold text-[#16A34A]">
                          {isBn ? 'আপনার নিট লাভ:' : 'Your Net Profit:'}
                        </span>
                        <span className="font-extrabold font-mono-num text-sm text-[#16A34A]">
                          +{formatBDT(pkg.profitMinor, language)}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-1.5 text-xs text-[#64748B] dark:text-slate-300">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        <span>
                          {isBn ? 'প্রতি পোস্টে আয়:' : 'Per post reward:'}{' '}
                          <strong className="font-mono-num text-[#172033] dark:text-white">
                            {formatBDT(pkg.rewardPerPostMinor, language)}
                          </strong>
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        <span>
                          {isBn ? 'মোট পোস্ট টার্গেট:' : 'Target posts:'}{' '}
                          <strong className="font-mono-num text-[#172033] dark:text-white">
                            {pkg.totalPostsTarget}
                          </strong>
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        <span>
                          {isBn
                            ? 'পোস্ট করার সাথে সাথে ওয়ালেটে টাকা জমা হবে'
                            : 'Instant credit to your EARNIFY Wallet on every post'}
                        </span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(activeSub)}
                    onClick={() => setSelectedPkgId(isSelected ? null : pkg.id)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors ${
                      activeSub
                        ? 'bg-[#F5F7FB] dark:bg-slate-800 text-[#64748B] cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#172033] text-white'
                          : 'bg-[#2563EB] hover:bg-[#3B82F6] text-white'
                    }`}
                  >
                    {activeSub
                      ? isBn
                        ? 'একটি প্যাকেজ চালু আছে'
                        : 'Package Currently Active'
                      : isSelected
                        ? isBn
                          ? 'চেকআউট বন্ধ করুন'
                          : 'Close Checkout'
                        : isBn
                          ? `${formatBDT(pkg.priceMinor, language)} দিয়ে কিনুন`
                          : `Buy for ${formatBDT(pkg.priceMinor, language)}`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Checkout Box for Selected Monetization Package */}
          {selectedPkg && !activeSub && (
            <form
              onSubmit={handlePurchase}
              className="bg-white dark:bg-slate-900 border border-[#2563EB]/40 rounded-2xl p-6 space-y-4 max-w-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold">
                    {isBn ? 'প্যাকেজ অ্যাক্টিভেট করুন' : 'Activate Monetization Package'}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {isBn ? selectedPkg.nameBn : selectedPkg.nameEn}
                  </p>
                </div>
                <span className="text-lg font-extrabold font-mono-num text-[#2563EB]">
                  {formatBDT(selectedPkg.priceMinor, language)}
                </span>
              </div>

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
                    {m === 'wallet' ? (isBn ? 'ওয়ালেট' : 'Wallet') : m}
                  </button>
                ))}
              </div>

              {paymentMethod === 'wallet' ? (
                <div className="p-3.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <Wallet className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{isBn ? 'ওয়ালেট থেকে কাটবে:' : 'Wallet debit:'}</span>
                  </span>
                  <span className="font-bold font-mono-num">
                    {formatBDT(selectedPkg.priceMinor, language)}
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
                      placeholder="e.g. TXN50MONO"
                      className="w-full px-3 py-2 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm font-mono-num"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || (paymentMethod !== 'wallet' && Boolean(pendingOrder))}
                className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white text-xs font-semibold"
              >
                {busy
                  ? isBn
                    ? 'প্রসেসিং হচ্ছে...'
                    : 'Processing...'
                  : paymentMethod === 'wallet'
                    ? isBn
                      ? `${formatBDT(selectedPkg.priceMinor, language)} দিয়ে অ্যাক্টিভেট করুন`
                      : `Activate Now (${formatBDT(selectedPkg.priceMinor, language)})`
                    : isBn
                      ? `${paymentMethod} অর্ডার জমা দিন`
                      : `Submit ${paymentMethod} Order`}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Jobs Package */}
      {category === 'jobs' && (
        <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#2563EB]">
                {isBn ? 'জবস প্যাকেজ' : 'Jobs Package'}
              </p>
              <h2 className="text-lg font-bold">
                {isBn ? 'স্ট্যান্ডার্ড ডিজিটাল টাস্ক ও মাইক্রো-জবস' : 'Verified Digital Tasks & Micro-Jobs'}
              </h2>
              <p className="text-xs text-[#64748B] max-w-2xl">
                {isBn
                  ? 'বিজনেস ও ব্র্যান্ডের ভেরিফাইড টাস্ক, ডিজাইন, কনটেন্ট রাইটিং এবং ওয়েবসাইট টেস্টিং কাজ করে সরাসরি বিডিটি (৳) আয় করুন।'
                  : 'Complete verified business micro-tasks, design briefs, writing assignments, and testing jobs for escrow-backed BDT payouts.'}
              </p>
            </div>
            <Briefcase className="w-8 h-8 text-[#2563EB] shrink-0" />
          </div>
          <button
            type="button"
            onClick={() => navigate('tasks')}
            className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <span>{isBn ? 'চলমান জবস দেখুন' : 'Open Jobs & Tasks Marketplace'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      )}

      {/* Premium Jobs Package */}
      {category === 'premium-jobs' && (
        <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#7C3AED]">
                {isBn ? 'প্রিমিয়াম জবস প্যাকেজ' : 'Premium Jobs Package'}
              </p>
              <h2 className="text-lg font-bold">
                {isBn ? 'হাই-পেআউট ক্রিয়েটর ও প্রফেশনাল জবস' : 'High-Payout Creator & Professional Briefs'}
              </h2>
              <p className="text-xs text-[#64748B] max-w-2xl">
                {isBn
                  ? 'ভেরিফাইড ব্লু ব্যাজ ও দক্ষ প্রোফাইলের জন্য বিশেষ ব্র্যান্ড ক্যাম্পেইন, ভিডিও এডিটিং এবং হাই-ভ্যালু মাইক্রো-প্রজেক্ট অ্যাক্সেস।'
                  : 'Curated higher-payout creative campaigns, editing assignments, and verified business retainers.'}
              </p>
            </div>
            <Crown className="w-8 h-8 text-[#7C3AED] shrink-0" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('tasks')}
              className="px-4 py-2.5 rounded-xl bg-[#7C3AED] text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <span>{isBn ? 'প্রিমিয়াম কাজ খুঁজুন' : 'Browse Higher-Payout Tasks'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('store')}
              className="px-4 py-2.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold"
            >
              {isBn ? 'ব্লু ব্যাজ দিয়ে প্রোফাইল বুস্ট করুন' : 'Get Blue Verified Badge'}
            </button>
          </div>
        </section>
      )}

      {/* Prime Jobs Package */}
      {category === 'prime-jobs' && (
        <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#06B6D4]">
                {isBn ? 'প্রাইম জবস প্যাকেজ' : 'Prime Jobs Package'}
              </p>
              <h2 className="text-lg font-bold">
                {isBn ? 'প্রাইম বিজনেস ক্যাম্পেইন ও প্রায়োরিটি জবস' : 'Prime Business Campaigns & Priority Projects'}
              </h2>
              <p className="text-xs text-[#64748B] max-w-2xl">
                {isBn
                  ? 'এসক্রো-সুরক্ষিত বিজনেস প্রজেক্টে সরাসরি কাজ এবং নিয়মিত পোস্ট মনিটাইজেশনের সমন্বয়ে প্রাইম ইনকাম।'
                  : 'Priority access to escrow-funded business campaigns and dedicated commercial creator contracts.'}
              </p>
            </div>
            <Gem className="w-8 h-8 text-[#06B6D4] shrink-0" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('business')}
              className="px-4 py-2.5 rounded-xl bg-[#06B6D4] text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <span>{isBn ? 'বিজনেস হাব খুলুন' : 'Open Business Hub'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('tasks')}
              className="px-4 py-2.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold"
            >
              {isBn ? 'প্রজেক্ট দেখুন' : 'View Active Projects'}
            </button>
          </div>
        </section>
      )}

      {/* More Packages */}
      {category === 'more' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#2563EB]" />
              <h3 className="text-sm font-bold">
                {isBn ? 'অফিশিয়াল ব্লু ভেরিফাইড ব্যাজ' : 'Official Blue Verified Badge'}
              </h3>
            </div>
            <p className="text-xs text-[#64748B]">
              {isBn
                ? 'মাত্র ৳৯৯.০০ দিয়ে আপনার প্রোফাইল ও পোস্টে ভেরিফাইড ব্লু ব্যাজ যুক্ত করুন।'
                : 'Add the animated Blue Verified Badge across your Profile and Posts for ৳99.00.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('store')}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
            >
              {isBn ? 'স্টোরে যান' : 'Open Store'}
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-[#7C3AED]" />
              <h3 className="text-sm font-bold">
                {isBn ? 'ক্রিয়েটর স্টুডিও ও ব্র্যান্ড প্রোগ্রাম' : 'Creator Studio Program'}
              </h3>
            </div>
            <p className="text-xs text-[#64748B]">
              {isBn
                ? 'কনটেন্ট অ্যানালিটিক্স, অরিজিনাল পোস্ট প্রোমোশন এবং ক্রিয়েটর স্টুডিও পরিচালনা করুন।'
                : 'Track creator analytics, post reach, and apply for official creator campaigns.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('creator')}
              className="px-4 py-2 rounded-xl bg-[#7C3AED] text-white text-xs font-semibold"
            >
              {isBn ? 'ক্রিয়েটর স্টুডিও' : 'Open Creator Studio'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
