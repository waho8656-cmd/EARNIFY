import React, { useRef, useState } from 'react';
import {
  Home,
  BadgeDollarSign,
  Newspaper,
  Package,
  Bell,
  Wallet,
  Gift,
  User,
  Settings,
  LifeBuoy,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  Plus,
  Globe,
  ShoppingBag,
} from 'lucide-react';
import { useEarnify } from '../context/EarnifyContext';
import { logoutUser } from '../firebase/auth';
import { formatBDT } from '../utils/format';
import { VerifiedBadge } from './VerifiedBadge';
import type { NavRoute } from '../types';

interface NavEntry {
  id: NavRoute;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  adminOnly?: boolean;
}

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    user,
    userDoc,
    wallet,
    language,
    setLanguage,
    t,
    theme,
    toggleTheme,
    activeRoute,
    navigate,
    searchQuery,
    setSearchQuery,
    unreadNotifications,
    openAuthModal,
    showToast,
    firestoreRuleNotice,
    setFirestoreRuleNotice,
  } = useEarnify();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const logoTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  const handleLogoClick = () => {
    const now = Date.now();
    const prev = logoTapRef.current;
    const nextCount = now - prev.lastAt > 2500 ? 1 : prev.count + 1;
    logoTapRef.current = { count: nextCount, lastAt: now };

    if (nextCount >= 5) {
      logoTapRef.current = { count: 0, lastAt: 0 };
      setMobileMenuOpen(false);
      navigate('admin');
      return;
    }

    if (activeRoute !== 'home') {
      navigate('home');
    }
  };

  const navItems: NavEntry[] = [
    { id: 'home', icon: Home },
    { id: 'monetization', icon: BadgeDollarSign },
    { id: 'feed', icon: Newspaper },
    { id: 'packages', icon: Package },
    { id: 'wallet', icon: Wallet },
    { id: 'referrals', icon: Gift },
    { id: 'store', icon: ShoppingBag },
    { id: 'settings', icon: Settings },
    { id: 'support', icon: LifeBuoy },
  ];

  const mobileBottomItems: NavEntry[] = [
    { id: 'home', icon: Home },
    { id: 'monetization', icon: BadgeDollarSign },
    { id: 'packages', icon: Package },
    { id: 'wallet', icon: Wallet },
    { id: 'profile', icon: User },
  ];

  const handleLogout = async () => {
    await logoutUser();
    showToast(language === 'bn' ? 'সাইন আউট সম্পন্ন হয়েছে।' : 'Signed out of EARNIFY.', 'info');
    navigate('home');
  };

  const earnifyLogoBadge = (
    <span className="inline-flex items-center rounded-xl dark:bg-white/95 dark:px-2 dark:py-0.5 transition-colors">
      <img
        src="/assets/aistudio/file_000000001ea48212b92e978f65a9f639_181cf54b.png"
        alt="EARNIFY"
        referrerPolicy="no-referrer"
        className="h-7 sm:h-9 w-auto max-w-[116px] sm:max-w-[160px] object-contain"
      />
    </span>
  );

  // Pre-login Landing Experience: Liquid-Glass sticky header + NO sidebar/bottom-nav/feature leaks
  if (!user) {
    const isBn = language === 'bn';
    return (
      <div className="min-h-screen bg-[#F5F7FB] dark:bg-slate-950 text-[#172033] dark:text-slate-100 flex flex-col">
        <header className="sticky top-0 z-40 h-16 overflow-hidden border-b border-white/60 dark:border-slate-800/80 bg-white/65 dark:bg-slate-900/75 backdrop-blur-2xl shadow-[0_6px_30px_rgba(37,99,235,0.08)]">
          {/* Liquid-glass ambient refraction sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden opacity-60 dark:opacity-35"
          >
            <div className="absolute -top-8 left-8 w-44 h-24 rounded-full bg-[#7C3AED]/20 blur-2xl" />
            <div className="absolute -top-6 left-1/3 w-52 h-24 rounded-full bg-[#EC4899]/15 blur-2xl" />
            <div className="absolute -top-8 right-12 w-48 h-24 rounded-full bg-[#F59E0B]/20 blur-2xl" />
          </div>

          <div className="relative max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-8">
            <button
              type="button"
              onClick={handleLogoClick}
              className="flex items-center shrink-0 focus:outline-none"
              aria-label="EARNIFY Home"
            >
              {earnifyLogoBadge}
            </button>

            {activeRoute === 'admin' ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="px-3 py-1.5 rounded-xl border border-[#E7ECF3] dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {isBn ? 'হোম পেজ' : 'Back to Home'}
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {isBn ? 'লগইন' : 'Login'}
                </button>
              </div>
            ) : (
              <>
                <nav
                  className="hidden md:flex items-center gap-6 text-sm font-medium text-[#172033]/80 dark:text-slate-200"
                  aria-label="Landing Navigation"
                >
                  <a
                    href="#about"
                    className="hover:text-[#2563EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    {isBn ? 'পরিচিতি' : 'About'}
                  </a>
                  <a
                    href="#how-it-works"
                    className="hover:text-[#2563EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    {isBn ? 'কাজের নিয়ম' : 'How It Works'}
                  </a>
                  <a
                    href="#payments"
                    className="hover:text-[#2563EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    {isBn ? 'পেমেন্ট' : 'Payments'}
                  </a>
                  <a
                    href="#faq"
                    className="hover:text-[#2563EB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    {isBn ? 'জিজ্ঞাসা (FAQ)' : 'FAQ'}
                  </a>
                </nav>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
                    className="px-2 sm:px-2.5 py-1.5 rounded-xl border border-white/80 dark:border-slate-700 bg-white/75 dark:bg-slate-800/75 text-xs font-semibold text-[#172033] dark:text-slate-200 flex items-center gap-1 whitespace-nowrap shrink-0"
                    title="Switch Language (English / বাংলা)"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{language === 'en' ? 'বাংলা' : 'EN'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="hidden sm:inline-flex p-2 rounded-xl border border-white/80 dark:border-slate-700 bg-white/75 dark:bg-slate-800/75 text-[#64748B] dark:text-slate-300"
                    aria-label="Toggle Light or Dark mode"
                  >
                    {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl border border-white/80 dark:border-slate-700 bg-white/85 dark:bg-slate-800/85 hover:bg-white text-[#172033] dark:text-slate-100 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    {isBn ? 'লগইন' : 'Login'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openAuthModal('register')}
                    className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors shadow-xs"
                  >
                    {isBn ? 'সাইন আপ' : 'Sign Up'}
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FB] dark:bg-slate-950 text-[#172033] dark:text-slate-100 flex flex-col">
      {/* Authenticated Liquid-Glass Top Header */}
      <header className="sticky top-0 z-30 h-16 overflow-hidden bg-white/80 dark:bg-slate-900/85 backdrop-blur-xl border-b border-[#E7ECF3] dark:border-slate-800 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 rounded-lg text-[#64748B] hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleLogoClick}
            className="flex items-center text-left whitespace-nowrap shrink-0"
            aria-label="EARNIFY Dashboard"
          >
            {earnifyLogoBadge}
          </button>
        </div>

        {/* Debounced / Live Search Bar */}
        <div className="hidden md:flex flex-1 max-w-xl relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (activeRoute !== 'tasks' && activeRoute !== 'packages' && e.target.value.trim()) {
                navigate('tasks');
              }
            }}
            placeholder={t.common.searchPlaceholder}
            aria-label={t.common.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700 text-[#172033] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        {/* Primary Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
            className="px-2 sm:px-2.5 py-1.5 rounded-lg border border-[#E7ECF3] dark:border-slate-700 text-xs font-medium text-[#172033] dark:text-slate-200 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0"
            title="Switch Language (English / বাংলা)"
          >
            <Globe className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{language === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-[#E7ECF3] dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
            aria-label="Toggle Light or Dark mode"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => navigate('notifications')}
            className="relative p-2 rounded-lg border border-[#E7ECF3] dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-semibold flex items-center justify-center font-mono-num">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('wallet')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-blue-300 text-xs font-semibold font-mono-num whitespace-nowrap shrink-0"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span className="font-mono-num">{formatBDT(wallet?.availableBalanceMinor || 0, language)}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('feed')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.common.createPost}</span>
          </button>
        </div>
      </header>

      {firestoreRuleNotice && (
        <div className="bg-[#F59E0B]/10 border-b border-[#F59E0B]/20 px-4 py-2 text-xs text-[#172033] dark:text-slate-200 flex items-center justify-between gap-4">
          <span>{firestoreRuleNotice}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('support')}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Setup Guide
            </button>
            <button
              type="button"
              onClick={() => setFirestoreRuleNotice(null)}
              className="text-[#64748B]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Responsive Shell */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-[#E7ECF3] dark:border-slate-800 bg-white dark:bg-slate-900 min-h-[calc(100vh-4rem)] p-4 justify-between">
          <nav className="space-y-1" aria-label="Primary Sidebar Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                activeRoute === item.id ||
                (activeRoute === 'task-details' && item.id === 'tasks');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-blue-300 font-semibold'
                      : 'text-[#64748B] dark:text-slate-400 hover:bg-[#F5F7FB] dark:hover:bg-slate-800 hover:text-[#172033] dark:hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3 whitespace-nowrap truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.nav[item.id]}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#2563EB] text-white text-[11px] font-mono-num">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-[#E7ECF3] dark:border-slate-800 space-y-3">
            {user && userDoc ? (
              <div className="flex items-center gap-3 px-2">
                <img
                  src={userDoc.photoURL || '/assets/aistudio/images__1__eafe3a32.jpeg'}
                  alt={userDoc.fullName}
                  className="w-9 h-9 rounded-full object-cover border border-[#E7ECF3] dark:border-slate-700"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold flex items-center gap-1 min-w-0">
                    <span className="truncate">{userDoc.fullName}</span>
                    {userDoc.isVerifiedBadge && <VerifiedBadge size="sm" />}
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">@{userDoc.username}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title={t.common.signOut}
                  className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#F5F7FB] dark:hover:bg-slate-800"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#64748B] px-2 leading-relaxed">
                EARNIFY · {t.common.currencyLabel} · {t.common.timezoneLabel}
              </p>
            )}
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 pb-24 lg:pb-8">{children}</main>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full overflow-y-auto p-4 flex flex-col justify-between z-10 border-r border-[#E7ECF3] dark:border-slate-800">
            <div>
              <div className="flex items-center justify-between pb-4 mb-3 border-b border-[#E7ECF3] dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleLogoClick}
                  className="flex items-center focus:outline-none"
                  aria-label="EARNIFY"
                >
                  {earnifyLogoBadge}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-[#64748B]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mb-3">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.common.searchPlaceholder}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#F5F7FB] dark:bg-slate-800 border border-[#E7ECF3] dark:border-slate-700"
                />
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        navigate(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium ${
                        active
                          ? 'bg-[#2563EB]/10 text-[#2563EB] font-semibold'
                          : 'text-[#64748B] dark:text-slate-400'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        <span>{t.nav[item.id]}</span>
                      </span>
                      {item.badge && item.badge > 0 ? (
                        <span className="px-1.5 py-0.5 rounded-md bg-[#2563EB] text-white text-[11px] font-mono-num">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>
            {user && (
              <button
                type="button"
                onClick={() => {
                  handleLogout();
                  setMobileMenuOpen(false);
                }}
                className="mt-4 flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-[#DC2626] hover:bg-[#DC2626]/10"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.common.signOut}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile 5-Item Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-[#E7ECF3] dark:border-slate-800 grid grid-cols-5"
        aria-label="Mobile Bottom Navigation"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                active ? 'text-[#2563EB] font-semibold' : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[64px]">{t.nav[item.id]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
