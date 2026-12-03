import React, { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Lock,
  ShieldCheck,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { MediaBox } from '../components/MediaBox';

interface FaqItem {
  id: string;
  category: 'platform' | 'payment';
  questionEn: string;
  questionBn: string;
  answerEn: string;
  answerBn: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is-earnify',
    category: 'platform',
    questionEn: 'What is EARNIFY and how can I earn legitimately here?',
    questionBn: 'EARNIFY কী এবং এখান থেকে কীভাবে বৈধভাবে আয় করা যায়?',
    answerEn:
      'EARNIFY is a unified Bangladesh social network, digital task marketplace, and creator platform. Verified businesses post real micro-projects—such as graphic design, video editing, Bengali copywriting, social promotions, and website testing—with upfront escrow budgets. You earn BDT directly for approved work or approved brand collaborations.',
    answerBn:
      'EARNIFY হলো বাংলাদেশের একটি সমন্বিত সোশ্যাল নেটওয়ার্ক, ডিজিটাল টাস্ক মার্কেটপ্লেস এবং ক্রিয়েটর প্ল্যাটফর্ম। নিবন্ধিত ব্যবসা প্রতিষ্ঠানগুলো এখানে গ্রাফিক ডিজাইন, ভিডিও এডিটিং, বাংলা কপিরাইটিং, মার্কেটিং এবং ওয়েবসাইট টেস্টিংয়ের মতো বাস্তব কাজ প্রকাশ করে। কাজ সম্পন্ন করে অনুমোদন পেলেই সরাসরি আপনার ওয়ালেটে BDT যুক্ত হয়।',
  },
  {
    id: 'no-deposit-rule',
    category: 'payment',
    questionEn: 'Do workers need to deposit money or buy a package to start working?',
    questionBn: 'কাজ শুরু করতে বা টাকা আয় করতে কি কোনো টাকা ডিপোজিট করতে হয়?',
    answerEn:
      'Never. Workers and creators never pay any registration fee, membership deposit, or task-unlock fee on EARNIFY. Only registered commercial businesses deposit campaign escrow funds when hiring workers or creators.',
    answerBn:
      'না, কখনোই না। EARNIFY-তে কাজ বা আয় করার জন্য কোনো রেজিস্ট্রেশন ফি, ডিপোজিট বা প্যাকেজ কিনতে হয় না। শুধুমাত্র যেসব ব্যবসা প্রতিষ্ঠান কাজ পোস্ট করে ও কর্মী নিয়োগ দেয়, তারাই কাজের বাজেট আগে থেকেই এসক্রোতে জমা রাখে।',
  },
  {
    id: 'payment-methods',
    category: 'payment',
    questionEn: 'How do withdrawals work with bKash, Nagad, and Bank Transfer?',
    questionBn: 'বিকাশ, নগদ ও ব্যাংক ট্রান্সফারের মাধ্যমে টাকা তোলা কীভাবে কাজ করে?',
    answerEn:
      'Once your approved earnings reach at least ৳100.00, open Wallet inside your account, choose bKash, Nagad, or Bangladesh Bank Transfer, enter your verified account number, and submit a withdrawal request. Finance reviews every request against our append-only paisa ledger before releasing funds.',
    answerBn:
      'আপনার অনুমোদিত ব্যালেন্স কমপক্ষে ৳১০০.০০ হলেই অ্যাকাউন্টের ওয়ালেট থেকে বিকাশ, নগদ অথবা বাংলাদেশি ব্যাংক ট্রান্সফার বেছে নিয়ে উত্তোলনের অনুরোধ পাঠাতে পারবেন। অ্যাডমিন/ফাইন্যান্স টিম লেজার যাচাই করে পেমেন্ট সম্পন্ন করে।',
  },
  {
    id: 'fees-and-minimum',
    category: 'payment',
    questionEn: 'What are the minimum withdrawal amount and gateway fees?',
    questionBn: 'সর্বনিম্ন উত্তোলন সীমা এবং গেটওয়ে চার্জ কত?',
    answerEn:
      'The minimum withdrawal is ৳100.00. Standard gateway processing fees are 1.5% for bKash and Nagad, or a flat ৳25.00 for Bank Transfer. You always see the exact fee and net payout in BDT before confirming any request.',
    answerBn:
      'সর্বনিম্ন উত্তোলন সীমা ৳১০০.০০। বিকাশ ও নগদের ক্ষেত্রে গেটওয়ে চার্জ ১.৫% এবং ব্যাংক ট্রান্সফারে ফ্ল্যাট ৳২৫.০০। অনুরোধ সাবমিট করার আগেই আপনি কত টাকা ফি এবং নিট কত টাকা পাবেন তা স্পষ্ট দেখতে পারবেন।',
  },
  {
    id: 'escrow-protection',
    category: 'payment',
    questionEn: 'How are my earnings protected if a business delays or disputes work?',
    questionBn: 'কোনো ব্যবসা প্রতিষ্ঠান পেমেন্ট আটকে রাখলে বা ডিসপিউট হলে সমাধান কীভাবে হয়?',
    answerEn:
      'Businesses must fund the full worker budget plus service fee into Business Escrow before a campaign goes live. If a valid submission is unfairly rejected, you can open a Task Dispute directly on the task page so platform moderators review the evidence and protect earned payouts.',
    answerBn:
      'প্রতিটি ক্যাম্পেইন পাবলিশ করার আগেই ব্যবসা প্রতিষ্ঠানকে সম্পূর্ণ বাজেট এসক্রোতে জমা রাখতে হয়। কোনো সঠিক কাজ অন্যায়ভাবে বাতিল হলে আপনি টাস্ক পেজ থেকেই ডিসপিউট খুলতে পারবেন এবং মডারেটররা প্রমাণ যাচাই করে ন্যায্য পেমেন্ট নিশ্চিত করবেন।',
  },
  {
    id: 'creator-and-business',
    category: 'platform',
    questionEn: 'Can I use one account for social posts, creator monetization, and business hiring?',
    questionBn: 'একই অ্যাকাউন্ট দিয়ে কি সোশ্যাল পোস্ট, ক্রিয়েটর আয় এবং বিজনেস হায়ারিং করা যাবে?',
    answerEn:
      'Yes. After signing in, you can share social posts and stories, join communities, apply for Creator Studio monetization once eligible, or register a Business Hub profile to fund escrow and hire freelancers—all from one dashboard.',
    answerBn:
      'হ্যাঁ। লগইন করার পর একই ড্যাশবোর্ড থেকে আপনি সোশ্যাল পোস্ট ও স্টোরি শেয়ার করতে পারবেন, কমিউনিটিতে যুক্ত হতে পারবেন, ক্রিয়েটর মনিটাইজেশনের জন্য আবেদন করতে পারবেন এবং চাইলে বিজনেস হাব থেকে ক্যাম্পেইনও পরিচালনা করতে পারবেন।',
  },
  {
    id: 'age-and-safety',
    category: 'platform',
    questionEn: 'Why is 18+ age verification needed for paid tasks and withdrawals?',
    questionBn: 'পেইড টাস্ক ও টাকা উত্তোলনের জন্য ১৮+ বয়স যাচাই কেন প্রয়োজন?',
    answerEn:
      'To comply with Bangladesh financial regulations and mobile banking requirements, paid task contracts, business escrow, and BDT withdrawals require an 18+ account. EARNIFY also never asks for your bKash/Nagad PIN or OTP.',
    answerBn:
      'বাংলাদেশের আর্থিক নীতিমালা এবং মোবাইল ব্যাংকিং নিয়ম মেনে চলার জন্য পেইড টাস্ক, বিজনেস এসক্রো এবং টাকা উত্তোলনের ক্ষেত্রে ১৮+ অ্যাকাউন্ট প্রয়োজন। মনে রাখবেন, EARNIFY কখনোই আপনার বিকাশ/নগদ পিন বা ওটিপি চায় না।',
  },
];

export const LandingPage: React.FC = () => {
  const { language, openAuthModal, navigate } = useEarnify();
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);
  const [faqFilter, setFaqFilter] = useState<'all' | 'platform' | 'payment'>('all');

  const isBn = language === 'bn';
  const visibleFaqs =
    faqFilter === 'all' ? FAQ_ITEMS : FAQ_ITEMS.filter((item) => item.category === faqFilter);

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* 1. Hero Section */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 min-w-0 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-4 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
              <span>{isBn ? 'বাংলাদেশ' : 'Bangladesh'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">BDT (৳)</span>
              <span aria-hidden="true">·</span>
              <span>Asia/Dhaka</span>
              <span aria-hidden="true">·</span>
              <span>bKash · Nagad · Bank</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-[#172033] dark:text-white leading-[1.15] break-words">
              {isBn
                ? 'যুক্ত হোন, দক্ষতা দেখান এবং যাচাইকৃত কাজের মাধ্যমে নিরাপদে আয় করুন।'
                : 'Connect, Create, and Earn Safely Through Verified Commerce.'}
            </h1>

            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-400 max-w-2xl leading-relaxed">
              {isBn
                ? 'EARNIFY হলো বাংলাদেশের জন্য নির্মিত একটি পূর্ণাঙ্গ সোশ্যাল নেটওয়ার্ক, ডিজিটাল টাস্ক মার্কেটপ্লেস এবং ক্রিয়েটর প্ল্যাটফর্ম। সম্পূর্ণ ফ্রি অ্যাকাউন্ট খুলে প্রকৃত বিজনেস টাস্ক সম্পন্ন করুন এবং স্বচ্ছ BDT ওয়ালেটের মাধ্যমে বিকাশ, নগদ বা ব্যাংকে টাকা তুলুন।'
                : 'EARNIFY brings together social networking, escrow-backed digital micro-projects, creator monetization, and an auditable BDT wallet in one place. Sign in to access tasks, communities, creator tools, and verified payouts.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{isBn ? 'ফ্রি অ্যাকাউন্ট খুলুন' : 'Create Free Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="px-5 py-3 rounded-xl border border-[#E7ECF3] dark:border-slate-700 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 text-sm font-semibold text-[#172033] dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {isBn ? 'লগইন করুন' : 'Sign In'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 min-w-0 min-h-[220px] sm:min-h-[280px]">
          <MediaBox
            src="/src/assets/images/earnify_hero_banner_1796290126513.jpg"
            alt="EARNIFY collaborative digital creator studio in Dhaka"
            className="w-full h-full object-cover"
            aspectClass="aspect-video lg:aspect-auto lg:h-full"
          />
        </div>
      </section>

      {/* Key Payment & Trust Guarantees Strip (4-column KPI strip below hero) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-1">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            {isBn ? 'কর্মীদের জন্য ডিপোজিট' : 'Worker Entry Deposit'}
          </p>
          <p className="text-xl sm:text-2xl font-bold font-mono-num text-[#16A34A]">৳0.00</p>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
            {isBn ? '১০০% ফ্রি জয়েনিং ও কাজ' : 'Zero deposit-to-earn'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-1">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            {isBn ? 'সর্বনিম্ন উইথড্র' : 'Minimum Withdrawal'}
          </p>
          <p className="text-xl sm:text-2xl font-bold font-mono-num text-[#172033] dark:text-white">
            ৳100.00
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
            {isBn ? 'বিকাশ · নগদ · ব্যাংক' : 'bKash · Nagad · Bank'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-1">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            {isBn ? 'মোবাইল গেটওয়ে ফি' : 'bKash / Nagad Fee'}
          </p>
          <p className="text-xl sm:text-2xl font-bold font-mono-num text-[#2563EB]">1.5%</p>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
            {isBn ? 'স্বচ্ছ ও স্বয়ংক্রিয় হিসাব' : 'Transparent upfront fee'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-1">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            {isBn ? 'ক্যাম্পেইন নিরাপত্তা' : 'Campaign Protection'}
          </p>
          <p className="text-xl sm:text-2xl font-bold font-mono-num text-[#7C3AED]">100%</p>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
            {isBn ? 'অগ্রিম এসক্রো ফান্ডিং' : 'Upfront Business Escrow'}
          </p>
        </div>
      </section>

      {/* 2. About EARNIFY & Core Capabilities (Bento / Editorial Numbering) */}
      <section id="about" className="space-y-6 scroll-mt-24">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[#2563EB]">
            {isBn ? 'EARNIFY সম্পর্কে জানুন' : 'About EARNIFY'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
            {isBn
              ? 'সোশ্যাল কমিউনিটি, দক্ষতার কাজ এবং সুরক্ষিত পেমেন্ট—সব এক প্ল্যাটফর্মে'
              : 'Real Commercial Work, Creator Growth, and Transparent Ledger Accounting'}
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
            {isBn
              ? 'লগইন করার পর আপনি ড্যাশবোর্ডের প্রতিটি ফিচার যেমন—টাস্ক মার্কেটপ্লেস, সোশ্যাল ফিড, ক্রিয়েটর স্টুডিও, কমিউনিটি, বিজনেস হাব এবং BDT ওয়ালেট ব্যবহার করতে পারবেন।'
              : 'Once signed in, your workspace unlocks the Social Feed, verified Digital Task Marketplace, Creator Studio, Business Hub, and BDT Wallet—all connected by a single verified account.'}
          </p>
        </div>

        <div id="how-it-works" className="grid grid-cols-1 md:grid-cols-12 gap-5 scroll-mt-24">
          <div className="md:col-span-7 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span className="font-mono-num font-bold text-[#2563EB]">01.</span>
              <Briefcase className="w-4 h-4 text-[#2563EB]" />
            </div>
            <h3 className="text-lg font-bold text-[#172033] dark:text-white">
              {isBn
                ? '০১. যাচাইকৃত ডিজিটাল টাস্ক মার্কেটপ্লেস'
                : '01. Verified Digital Task Marketplace'}
            </h3>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {isBn
                ? 'নিবন্ধিত ব্যবসাগুলো ডিজাইন, ভিডিও এডিটিং, বাংলা কন্টেন্ট লেখা, ওয়েবসাইট টেস্টিং এবং ডিজিটাল মার্কেটিংয়ের মতো প্রকৃত কাজ প্রকাশ করে। প্রতিটি কাজের পেমেন্ট আগে থেকেই বিজনেস এসক্রোতে সংরক্ষিত থাকে, ফলে অনুমোদনের সাথে সাথেই আপনার ওয়ালেটে টাকা জমা হয়।'
                : 'Registered Bangladeshi brands publish real micro-projects in design, video editing, Bengali copywriting, marketing, and QA testing. Every task budget is locked in escrow before publishing so approved deliveries credit your BDT wallet cleanly.'}
            </p>
          </div>

          <div className="md:col-span-5 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span className="font-mono-num font-bold text-[#7C3AED]">02.</span>
              <Video className="w-4 h-4 text-[#7C3AED]" />
            </div>
            <h3 className="text-lg font-bold text-[#172033] dark:text-white">
              {isBn ? '০২. সোশ্যাল ফিড ও ক্রিয়েটর স্টুডিও' : '02. Social Feed & Creator Studio'}
            </h3>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {isBn
                ? 'মৌলিক পোস্ট, ছবি, ভিডিও এবং স্টোরি শেয়ার করুন, কমিউনিটি গড়ে তুলুন এবং যোগ্যতা অর্জনের পর ক্রিয়েটর মনিটাইজেশন ও ব্র্যান্ড স্পন্সরশিপের জন্য আবেদন করুন।'
                : 'Share original posts and 24-hour stories, grow followers across Dhaka & national communities, and apply for Creator Studio monetization and brand sponsorships.'}
            </p>
          </div>

          <div className="md:col-span-5 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span className="font-mono-num font-bold text-[#06B6D4]">03.</span>
              <Users className="w-4 h-4 text-[#06B6D4]" />
            </div>
            <h3 className="text-lg font-bold text-[#172033] dark:text-white">
              {isBn ? '০৩. বিজনেস ক্যাম্পেইন হাব' : '03. Business Campaign Hub'}
            </h3>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {isBn
                ? 'ব্যবসা প্রতিষ্ঠানগুলো সহজেই এসক্রো ফান্ড জমা দিয়ে টাস্ক তৈরি করতে, দক্ষ কর্মী নিয়োগ দিতে, কাজের প্রমাণ যাচাই করতে এবং স্বয়ংক্রিয়ভাবে পেমেন্ট রিলিজ করতে পারে।'
                : 'Businesses register once, deposit commercial campaign escrow in BDT, assign vetted applicants, review work evidence, and settle verified payouts effortlessly.'}
            </p>
          </div>

          <div className="md:col-span-7 bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span className="font-mono-num font-bold text-[#16A34A]">04.</span>
              <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            </div>
            <h3 className="text-lg font-bold text-[#172033] dark:text-white">
              {isBn
                ? '০৪. শতভাগ বৈধ আয় — কোনো ভুয়া ইনভেস্টমেন্ট নয়'
                : '04. Real Commercial Value — Zero Ponzi or Deposit Schemes'}
            </h3>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {isBn
                ? 'EARNIFY-তে ডিপোজিট করে দৈনিক লাভ, পিরামিড রেফারেল বা ভুয়া ক্লিকের কোনো ব্যবস্থা নেই। শুধুমাত্র সম্পন্ন কাজ, অনুমোদিত ক্রিয়েটর ক্যাম্পেইন এবং প্রকৃত বাণিজ্যিক সেবার মাধ্যমেই আয় হয়।'
                : 'EARNIFY strictly prohibits deposit-to-earn plans, guaranteed daily ROI, fake engagement bots, or pyramid chains. Every taka earned comes from verified work or approved creator sponsorships.'}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Payment & Withdrawal Transparency */}
      <section
        id="payments"
        className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 scroll-mt-24"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E7ECF3] dark:border-slate-800 pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-[#16A34A]">
              {isBn ? 'স্বচ্ছ পেমেন্ট ও লেজার ব্যবস্থা' : 'Transparent Payment & Ledger Architecture'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
              {isBn
                ? 'কীভাবে আয় জমা হয় এবং কীভাবে বিকাশ, নগদ ও ব্যাংকে টাকা পাবেন'
                : 'How Earnings Are Verified and Paid Out in BDT (৳)'}
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono-num shrink-0">
            <Wallet className="w-4 h-4 text-[#2563EB]" />
            <span>Paisa-Accurate Ledger</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-2">
            <p className="text-xs font-mono-num font-semibold text-[#2563EB]">bKash</p>
            <h3 className="text-base font-bold text-[#172033] dark:text-white">
              {isBn ? 'বিকাশ পার্সোনাল বা এজেন্ট ওয়ালেট' : 'bKash Mobile Wallet'}
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {isBn
                ? 'সর্বনিম্ন উত্তোলন ৳১০০.০০। গেটওয়ে ফি ১.৫%। যেমন: ৳২০০.০০ তুললে ফি ৳৩.০০ কেটে নিট ৳১৯৭.০০ আপনার বিকাশ নম্বরে পাঠানো হবে।'
                : 'Minimum withdrawal ৳100.00 with a transparent 1.5% gateway fee. For example, withdrawing ৳200.00 incurs ৳3.00 fee for a net payout of ৳197.00.'}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-mono-num font-semibold text-[#F59E0B]">Nagad</p>
            <h3 className="text-base font-bold text-[#172033] dark:text-white">
              {isBn ? 'নগদ মোবাইল ওয়ালেট' : 'Nagad Mobile Wallet'}
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {isBn
                ? 'সর্বনিম্ন উত্তোলন ৳১০০.০০। গেটওয়ে ফি ১.৫%। ফাইন্যান্স টিম যাচাই করার পর প্রতিটি ট্রানজেকশনের রেফারেন্স আইডি আপনার ওয়ালেটে যুক্ত হয়।'
                : 'Minimum withdrawal ৳100.00 with a 1.5% gateway fee. Every approved payout logs an auditable reference number inside your Wallet history.'}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-mono-num font-semibold text-[#16A34A]">Bank Transfer</p>
            <h3 className="text-base font-bold text-[#172033] dark:text-white">
              {isBn ? 'বাংলাদেশ ব্যাংক ট্রান্সফার' : 'Bangladesh Bank Transfer'}
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {isBn
                ? 'সর্বনিম্ন উত্তোলন ৳১০০.০০ এবং ফ্ল্যাট ব্যাংক প্রসেসিং ফি ৳২৫.০০। বড় অঙ্কের ক্রিয়েটর বা ফ্রিল্যান্স পেমেন্টের জন্য সাশ্রয়ী ও নিরাপদ মাধ্যম।'
                : 'Minimum withdrawal ৳100.00 with a flat ৳25.00 transfer fee—ideal for larger freelance or creator payouts directly to your local bank account.'}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E7ECF3] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#64748B] dark:text-slate-400">
          <div className="flex items-start sm:items-center gap-2">
            <Lock className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5 sm:mt-0" />
            <span>
              {isBn
                ? 'সুরক্ষা সতর্কতা: EARNIFY কখনোই আপনার বিকাশ/নগদ পিন, পাসওয়ার্ড বা ওটিপি চায় না।'
                : 'Security Promise: EARNIFY never asks for your bKash/Nagad PIN, password, or OTP.'}
            </span>
          </div>
          <span className="font-mono-num shrink-0">
            {isBn ? 'অবস্থা: Requested → Paid' : 'Status flow: Requested → Paid'}
          </span>
        </div>
      </section>

      {/* 4. Interactive FAQ Section */}
      <section id="faq" className="space-y-5 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#2563EB]">
              {isBn ? 'সচরাচর জিজ্ঞাসিত প্রশ্ন (FAQ)' : 'Frequently Asked Questions'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
              {isBn
                ? 'ওয়েবসাইট ও পেমেন্ট সম্পর্কে আপনার সব প্রশ্নের উত্তর'
                : 'Everything You Need to Know About EARNIFY & Payments'}
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setFaqFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                faqFilter === 'all'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#64748B] hover:text-[#172033] dark:hover:text-white'
              }`}
            >
              {isBn ? 'সব প্রশ্ন' : 'All'}
            </button>
            <button
              type="button"
              onClick={() => setFaqFilter('platform')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                faqFilter === 'platform'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#64748B] hover:text-[#172033] dark:hover:text-white'
              }`}
            >
              {isBn ? 'প্ল্যাটফর্ম' : 'Platform'}
            </button>
            <button
              type="button"
              onClick={() => setFaqFilter('payment')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                faqFilter === 'payment'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#64748B] hover:text-[#172033] dark:hover:text-white'
              }`}
            >
              {isBn ? 'পেমেন্ট ও টাকা' : 'Payments'}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl divide-y divide-[#E7ECF3] dark:divide-slate-800">
          {visibleFaqs.map((item, idx) => {
            const isOpen = openFaqId === item.id;
            return (
              <div key={item.id} className="p-5 sm:p-6">
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                  aria-expanded={isOpen}
                  className="w-full flex items-start justify-between gap-4 text-left"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="font-mono-num text-xs font-bold text-[#2563EB] mt-1 shrink-0">
                      0{idx + 1}.
                    </span>
                    <span className="text-sm sm:text-base font-bold text-[#172033] dark:text-white leading-snug">
                      {isBn ? item.questionBn : item.questionEn}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#64748B] shrink-0 mt-1 transition-transform ${
                      isOpen ? 'rotate-180 text-[#2563EB]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 pl-8 text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                    {isBn ? item.answerBn : item.answerEn}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Conversion Block */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-[#16A34A] font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {isBn ? 'লগইন করলেই সম্পূর্ণ ড্যাশবোর্ড আনলক হবে' : 'Sign in to unlock your full EARNIFY workspace'}
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#172033] dark:text-white">
            {isBn
              ? 'কাজ শুরু করতে বা বিজনেস ক্যাম্পেইন চালাতে আজই যোগ দিন'
              : 'Ready to Connect, Create, Work, and Earn in BDT?'}
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
            {isBn
              ? 'অ্যাকাউন্ট খোলার সাথে সাথেই আপনি টাস্ক মার্কেটপ্লেস, সোশ্যাল ফিড, ক্রিয়েটর স্টুডিও এবং সুরক্ষিত BDT ওয়ালেট ব্যবহার করতে পারবেন।'
              : 'Create your free account or sign in to browse live business tasks, connect with creators, and manage your BDT earnings.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="px-5 py-2.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 text-sm font-semibold whitespace-nowrap"
          >
            {isBn ? 'লগইন' : 'Login'}
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('register')}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
          >
            <span>{isBn ? 'সাইন আপ করুন' : 'Sign Up Free'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="pt-4 pb-6 border-t border-[#E7ECF3] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-[#172033] dark:text-slate-200">EARNIFY</span>
          <span aria-hidden="true">·</span>
          <span>Connect. Create. Work. Earn.</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">BDT (৳)</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <a href="#payments" className="hover:text-[#172033] dark:hover:text-white transition-colors">
            {isBn ? 'পেমেন্ট নীতিমালা' : 'Payment Policy'}
          </a>
          <a href="#faq" className="hover:text-[#172033] dark:hover:text-white transition-colors">
            {isBn ? 'এফএকিউ' : 'FAQ'}
          </a>
        </div>
      </footer>
    </div>
  );
};
