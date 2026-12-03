import React, { useEffect, useState } from 'react';
import {
  BadgeDollarSign,
  Bell,
  Camera,
  ChevronDown,
  ChevronRight,
  Copy,
  Gift,
  Globe,
  KeyRound,
  LifeBuoy,
  LogOut,
  Moon,
  MoreVertical,
  Package,
  QrCode,
  RotateCcw,
  Search,
  ShoppingBag,
  Sun,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { logoutUser } from '../firebase/auth';
import { useEarnify } from '../context/EarnifyContext';
import { formatBDT, sanitizeText } from '../utils/format';
import { VerifiedBadge } from '../components/VerifiedBadge';
import type { NavRoute } from '../types';

const DEFAULT_AVATAR_URL = '/assets/aistudio/images__1__eafe3a32.jpeg';

async function prepareAvatarDataUrl(file: File): Promise<string> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG, or WebP image.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image must be 10 MB or smaller.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas image processing unavailable.'));
          return;
        }
        const minDim = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minDim) / 2);
        const sy = Math.max(0, (img.height - minDim) / 2);
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outType, 0.88));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

interface ProfileMenuRow {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  badgeCount?: number;
  route?: NavRoute;
  onClick?: () => void;
}

export const ProfilePage: React.FC = () => {
  const {
    user,
    userDoc,
    userProfile,
    wallet,
    language,
    setLanguage,
    theme,
    toggleTheme,
    unreadNotifications,
    navigate,
    openAuthModal,
    refreshState,
    showToast,
  } = useEarnify();

  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [skillsText, setSkillsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [accountExpanded, setAccountExpanded] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuFilter, setMenuFilter] = useState('');
  const [overflowOpen, setOverflowOpen] = useState(false);

  const isBn = language === 'bn';

  useEffect(() => {
    if (userDoc) setFullName(userDoc.fullName);
    if (userProfile) {
      setBio(userProfile.bio || '');
      setDistrict(userProfile.district || 'Dhaka');
      setSkillsText((userProfile.skills || []).join(', '));
    }
  }, [userDoc, userProfile]);

  const handleAvatarUpload = async (file: File) => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    setUploadingPhoto(true);
    try {
      const dataUrl = await prepareAvatarDataUrl(file);
      await apiRequest('/api/profile/avatar', {
        method: 'POST',
        requireAuth: true,
        body: { dataUrl },
      });
      await refreshState();
      showToast(
        isBn ? 'প্রোফাইল ছবি সফলভাবে পরিবর্তন হয়েছে।' : 'Profile photo updated successfully.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleResetAvatar = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    setUploadingPhoto(true);
    setOverflowOpen(false);
    try {
      await apiRequest('/api/profile/avatar', {
        method: 'POST',
        requireAuth: true,
        body: { resetDefault: true },
      });
      await refreshState();
      showToast(
        isBn ? 'ডিফল্ট প্রোফাইল ছবি সেট করা হয়েছে।' : 'Default profile photo restored.',
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not reset photo.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setSaving(true);
    try {
      const cleanName = sanitizeText(fullName, 80);
      const cleanBio = sanitizeText(bio, 300);
      const cleanDistrict = sanitizeText(district, 40);
      const skills = skillsText
        .split(',')
        .map((s) => sanitizeText(s, 30))
        .filter(Boolean)
        .slice(0, 10);

      await apiRequest('/api/profile/update', {
        method: 'POST',
        requireAuth: true,
        body: {
          fullName: cleanName,
          bio: cleanBio,
          district: cleanDistrict,
          skills,
        },
      });
      await refreshState();
      setAccountExpanded(false);
      showToast(isBn ? 'প্রোফাইল আপডেট সম্পন্ন।' : 'Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(isBn ? `${label} কপি হয়েছে।` : `${label} copied.`, 'success');
    } catch {
      showToast(value, 'info');
    }
  };

  const handleSignOut = async () => {
    setOverflowOpen(false);
    await logoutUser();
    showToast(isBn ? 'সাইন আউট সম্পন্ন হয়েছে।' : 'Signed out of EARNIFY.', 'info');
    navigate('home');
  };

  const currentAvatar = userDoc?.photoURL || DEFAULT_AVATAR_URL;
  const isCustomAvatar = currentAvatar !== DEFAULT_AVATAR_URL;

  const menuRows: ProfileMenuRow[] = [
    {
      id: 'account',
      title: isBn ? 'অ্যাকাউন্ট' : 'Account',
      subtitle: isBn ? 'নাম, বায়ো, জেলা, স্কিলস' : 'Name, Username, Bio, Skills',
      icon: User,
      iconBg: 'bg-[#2B95F2]',
      onClick: () => setAccountExpanded((v) => !v),
    },
    {
      id: 'wallet',
      title: isBn ? 'ওয়ালেট ও আয়' : 'Wallet & Earnings',
      subtitle: `${formatBDT(wallet?.availableBalanceMinor || 0, language)} · ${
        isBn ? 'উইথড্র ও ডিপোজিট' : 'Withdrawals & Deposits'
      }`,
      icon: Wallet,
      iconBg: 'bg-[#F59E0B]',
      route: 'wallet',
    },
    {
      id: 'store',
      title: isBn ? 'EARNIFY স্টোর' : 'EARNIFY Store',
      subtitle: userDoc?.isVerifiedBadge
        ? isBn
          ? 'ব্লু ব্যাজ সক্রিয় আছে'
          : 'Blue Verified Badge Active'
        : isBn
          ? 'ব্লু ভেরিফাইড ব্যাজ · ৳99.00'
          : 'Blue Verified Badge · ৳99.00',
      icon: ShoppingBag,
      iconBg: 'bg-[#8B5CF6]',
      route: 'store',
    },
    {
      id: 'privacy',
      title: isBn ? 'প্রাইভেসি ও সিকিউরিটি' : 'Privacy & Security',
      subtitle: isBn ? 'অ্যাকাউন্ট স্ট্যাটাস ও পাসওয়ার্ড' : 'Account Status, Security Controls',
      icon: KeyRound,
      iconBg: 'bg-[#22C55E]',
      route: 'settings',
    },
    {
      id: 'notifications',
      title: isBn ? 'নোটিফিকেশন' : 'Notifications',
      subtitle:
        unreadNotifications > 0
          ? isBn
            ? `${unreadNotifications}টি অপঠিত বার্তা`
            : `${unreadNotifications} unread alerts`
          : isBn
            ? 'টাস্ক, পেআউট ও আপডেট'
            : 'Alerts, Tasks, Payouts',
      icon: Bell,
      iconBg: 'bg-[#EF4444]',
      badgeCount: unreadNotifications,
      route: 'notifications',
    },
    {
      id: 'monetization',
      title: isBn ? 'পোস্ট মনিটাইজেশন' : 'Post Monetization',
      subtitle: isBn
        ? 'পোস্ট করে আয় করুন ও ওয়ালেটে নিন'
        : 'Earn from posts directly into Wallet',
      icon: BadgeDollarSign,
      iconBg: 'bg-[#16A34A]',
      route: 'monetization',
    },
    {
      id: 'packages',
      title: isBn ? 'প্যাকেজেস ও জবস' : 'Packages & Jobs',
      subtitle: isBn
        ? 'মনিটাইজেশন, জবস, প্রিমিয়াম ও প্রাইম প্যাকেজ'
        : 'Monetization, Jobs, Premium & Prime Tiers',
      icon: Package,
      iconBg: 'bg-[#2563EB]',
      route: 'packages',
    },
    {
      id: 'communities',
      title: isBn ? 'কমিউনিটি ও নেটওয়ার্ক' : 'Communities & Network',
      subtitle: `${userProfile?.followersCount || 0} ${
        isBn ? 'ফলোয়ার' : 'followers'
      } · ${userProfile?.followingCount || 0} ${isBn ? 'ফলোয়িং' : 'following'}`,
      icon: Users,
      iconBg: 'bg-[#06B6D4]',
      route: 'communities',
    },
    {
      id: 'referrals',
      title: isBn ? 'রেফারেল ও বোনাস' : 'Referrals & Rewards',
      subtitle: `${isBn ? 'কোড:' : 'Code:'} ${userDoc?.referralCode || 'EARNIFY'}`,
      icon: Gift,
      iconBg: 'bg-[#F97316]',
      route: 'referrals',
    },
    {
      id: 'language',
      title: isBn ? 'ভাষা (Language)' : 'Language',
      subtitle: isBn ? 'বাংলা · English-এ পরিবর্তন করতে ট্যাপ করুন' : 'English · Tap to switch to বাংলা',
      icon: Globe,
      iconBg: 'bg-[#A855F7]',
      onClick: () => {
        const next = language === 'en' ? 'bn' : 'en';
        setLanguage(next);
        showToast(next === 'bn' ? 'ভাষা বাংলা করা হয়েছে।' : 'Language switched to English.', 'info');
      },
    },
    {
      id: 'appearance',
      title: isBn ? 'থিম ও ডার্ক মোড' : 'Appearance',
      subtitle:
        theme === 'light'
          ? isBn
            ? 'লাইট মোড চালু · ডার্ক মোড করতে ট্যাপ করুন'
            : 'Light Mode · Tap for Night Mode'
          : isBn
            ? 'ডার্ক মোড চালু · লাইট মোড করতে ট্যাপ করুন'
            : 'Night Mode · Tap for Light Mode',
      icon: theme === 'light' ? Moon : Sun,
      iconBg: 'bg-[#475569]',
      onClick: toggleTheme,
    },
    {
      id: 'support',
      title: isBn ? 'হেল্প ও সাপোর্ট' : 'Help & Support',
      subtitle: isBn ? 'এফএকিউ, নীতিমালা ও যোগাযোগ' : 'FAQ, Payout Policy & Contact',
      icon: LifeBuoy,
      iconBg: 'bg-[#14B8A6]',
      route: 'support',
    },
  ];

  const normalizedFilter = menuFilter.trim().toLowerCase();
  const visibleRows = normalizedFilter
    ? menuRows.filter(
        (r) =>
          r.title.toLowerCase().includes(normalizedFilter) ||
          r.subtitle.toLowerCase().includes(normalizedFilter)
      )
    : menuRows;

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-6">
      {/* Telegram-style Top Pill Controls */}
      <div className="relative flex items-center justify-between">
        <button
          type="button"
          onClick={() => setQrOpen((v) => !v)}
          className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.06)] flex items-center justify-center text-[#172033] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
          aria-label="Share Profile & Referral Code"
          title={isBn ? 'প্রোফাইল ও রেফারেল কোড শেয়ার' : 'Share Profile & Referral Code'}
        >
          <QrCode className="w-5 h-5" />
        </button>

        <div className="relative flex items-center gap-0.5 rounded-full bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.06)] px-1.5 py-1">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              setOverflowOpen(false);
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#172033] dark:text-slate-100 hover:bg-[#F1F5F9] dark:hover:bg-slate-800 transition-colors"
            aria-label="Search Profile Options"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => setOverflowOpen((v) => !v)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#172033] dark:text-slate-100 hover:bg-[#F1F5F9] dark:hover:bg-slate-800 transition-colors"
            aria-label="More Profile Actions"
          >
            <MoreVertical className="w-[18px] h-[18px]" />
          </button>

          {overflowOpen && (
            <div className="absolute right-0 top-12 z-20 w-52 rounded-2xl bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 shadow-lg py-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setAccountExpanded(true);
                  setOverflowOpen(false);
                }}
                className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 font-medium"
              >
                <User className="w-4 h-4 text-[#2B95F2]" />
                <span>{isBn ? 'প্রোফাইল এডিট করুন' : 'Edit Profile Info'}</span>
              </button>
              {isCustomAvatar && (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={handleResetAvatar}
                  className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 font-medium"
                >
                  <RotateCcw className="w-4 h-4 text-[#64748B]" />
                  <span>{isBn ? 'ডিফল্ট ছবি ফিরিয়ে আনুন' : 'Reset Default Photo'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 text-[#DC2626] hover:bg-[#DC2626]/10 font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>{isBn ? 'লগ আউট' : 'Sign Out'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Inline Search Filter Bar */}
      {searchOpen && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={menuFilter}
            onChange={(e) => setMenuFilter(e.target.value)}
            placeholder={isBn ? 'প্রোফাইল অপশন খুঁজুন...' : 'Search settings & options...'}
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#2B95F2]"
          />
          {menuFilter && (
            <button
              type="button"
              onClick={() => setMenuFilter('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Inline QR / Share Card */}
      {qrOpen && (
        <div className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-[24px] p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">
              {isBn ? 'প্রোফাইল ও রেফারেল শেয়ার' : 'Share Profile & Referral'}
            </h2>
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="p-1 rounded-lg text-[#64748B] hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => handleCopyText(`@${userDoc?.username || ''}`, 'Username')}
              className="px-3.5 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 flex items-center justify-between gap-2 font-mono-num"
            >
              <span className="truncate">@{userDoc?.username}</span>
              <Copy className="w-3.5 h-3.5 text-[#2B95F2] shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => handleCopyText(userDoc?.referralCode || '', 'Referral code')}
              className="px-3.5 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 flex items-center justify-between gap-2 font-mono-num"
            >
              <span className="truncate">{userDoc?.referralCode || 'EARNIFY'}</span>
              <Copy className="w-3.5 h-3.5 text-[#2B95F2] shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* Centered Telegram-Style Hero Avatar, Name & Handle */}
      <section className="flex flex-col items-center text-center pt-1 pb-2">
        <div className="relative">
          <img
            src={currentAvatar}
            alt={userDoc?.fullName || 'Profile'}
            referrerPolicy="no-referrer"
            className="w-28 h-28 rounded-full object-cover shadow-[0_6px_24px_rgba(15,23,42,0.1)] border-2 border-white dark:border-slate-800"
          />
          <label
            className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#2B95F2] hover:bg-[#1D7FD6] text-white border-[2.5px] border-[#F5F7FB] dark:border-slate-950 shadow-md flex items-center justify-center cursor-pointer transition-colors"
            title={isBn ? 'প্রোফাইল ছবি পরিবর্তন করুন' : 'Change profile photo'}
          >
            <Camera className="w-4 h-4" />
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploadingPhoto}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handleAvatarUpload(file);
              }}
            />
          </label>
        </div>

        <h1 className="mt-3.5 text-[22px] sm:text-2xl font-bold tracking-tight inline-flex items-center justify-center gap-1.5">
          <span>{userDoc?.fullName || 'EARNIFY Member'}</span>
          {userDoc?.isVerifiedBadge && <VerifiedBadge size="md" />}
        </h1>

        <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
          {userDoc?.country || 'Bangladesh'} · @{userDoc?.username}
        </p>

        {uploadingPhoto && (
          <p className="mt-1.5 text-xs font-medium text-[#2B95F2]">
            {isBn ? 'ছবি আপলোড হচ্ছে...' : 'Updating photo...'}
          </p>
        )}
      </section>

      {/* Expandable Account Editor Drawer (when "Account" row is tapped) */}
      {accountExpanded && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-[#E7ECF3] dark:border-slate-800 rounded-[28px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(15,23,42,0.04)] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">
              {isBn ? 'অ্যাকাউন্ট তথ্য এডিট করুন' : 'Edit Account Information'}
            </h2>
            <button
              type="button"
              onClick={() => setAccountExpanded(false)}
              className="p-1 rounded-lg text-[#64748B] hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                {isBn ? 'পুরো নাম' : 'Full Name'}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                {isBn ? 'জেলা / শহর' : 'District / City'}
              </label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">{isBn ? 'বায়ো' : 'Bio'}</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                isBn
                  ? 'আপনার দক্ষতা বা কাজ সম্পর্কে লিখুন...'
                  : 'Share your skills, creative focus, or services...'
              }
              className="w-full p-3.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              {isBn ? 'স্কিলস (কমা দিয়ে)' : 'Skills (comma separated)'}
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Graphic Design, Video Editing, Bengali Copywriting"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#2B95F2] hover:bg-[#1D7FD6] text-white text-xs font-semibold transition-colors"
            >
              {saving ? (isBn ? 'সেভ হচ্ছে...' : 'Saving...') : isBn ? 'সেভ করুন' : 'Save Changes'}
            </button>

            {isCustomAvatar && (
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={handleResetAvatar}
                className="px-3.5 py-2 rounded-xl border border-[#E7ECF3] dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isBn ? 'ডিফল্ট ছবি' : 'Reset Default Photo'}</span>
              </button>
            )}
          </div>
        </form>
      )}

      {/* Telegram-Style Single Rounded White List Card */}
      <section className="bg-white dark:bg-slate-900 border border-[#E7ECF3]/90 dark:border-slate-800 rounded-[28px] shadow-[0_2px_14px_rgba(15,23,42,0.04)] overflow-hidden divide-y divide-[#F1F5F9] dark:divide-slate-800/80">
        {visibleRows.length === 0 ? (
          <p className="p-6 text-center text-xs text-[#64748B]">
            {isBn ? 'কোনো অপশন পাওয়া যায়নি।' : 'No matching options found.'}
          </p>
        ) : (
          visibleRows.map((row) => {
            const Icon = row.icon;
            const isAccountRow = row.id === 'account';
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => {
                  if (row.onClick) row.onClick();
                  else if (row.route) navigate(row.route);
                }}
                className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3.5 text-left hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 active:bg-[#F1F5F9] transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-full ${row.iconBg} text-white flex items-center justify-center shrink-0 shadow-xs`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#172033] dark:text-slate-100 leading-snug truncate">
                      {row.title}
                    </p>
                    <p className="text-[12.5px] text-[#64748B] dark:text-slate-400 leading-snug truncate">
                      {row.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {row.badgeCount && row.badgeCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#2B95F2] text-white text-[11px] font-semibold font-mono-num">
                      {row.badgeCount}
                    </span>
                  ) : null}
                  {isAccountRow ? (
                    <ChevronDown
                      className={`w-4 h-4 text-[#94A3B8] transition-transform ${
                        accountExpanded ? 'rotate-180 text-[#2B95F2]' : ''
                      }`}
                    />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[#CBD5E1] dark:text-slate-600" />
                  )}
                </div>
              </button>
            );
          })
        )}
      </section>
    </div>
  );
};
