import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { FIRESTORE_NOTICE_EVENT } from '../firebase/errors';
import { translations, type TranslationBundle } from '../i18n/translations';
import { ToastContainer, type ToastItem } from '../components/Toast';
import { apiRequest } from '../services/api';
import type {
  BusinessRecord,
  CreatorProfile,
  Language,
  NavRoute,
  ThemeMode,
  UserDocument,
  UserProfilePublic,
  WalletAccount,
} from '../types';

interface EarnifyContextValue {
  user: User | null;
  authReady: boolean;
  userDoc: UserDocument | null;
  userProfile: UserProfilePublic | null;
  wallet: WalletAccount | null;
  business: BusinessRecord | null;
  creatorProfile: CreatorProfile | null;
  isAdmin: boolean;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationBundle;
  theme: ThemeMode;
  toggleTheme: () => void;
  activeRoute: NavRoute;
  navigate: (route: NavRoute, taskId?: string) => void;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  unreadNotifications: number;
  unreadMessages: number;
  authModalMode: 'login' | 'register' | null;
  openAuthModal: (mode: 'login' | 'register') => void;
  closeAuthModal: () => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  refreshState: () => Promise<void>;
  firestoreConnected: boolean;
  firestoreRuleNotice: string | null;
  setFirestoreRuleNotice: (msg: string | null) => void;
}

const EarnifyContext = createContext<EarnifyContextValue | undefined>(undefined);

const ADMIN_EMAIL = 'rahmangxhd@gmail.com';

export const EarnifyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userDoc, setUserDoc] = useState<UserDocument | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfilePublic | null>(null);
  const [wallet, setWallet] = useState<WalletAccount | null>(null);
  const [business, setBusiness] = useState<BusinessRecord | null>(null);
  const [creatorProfile, setCreatorProfile] = useState<CreatorProfile | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [language, setLanguageState] = useState<Language>('en');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [activeRoute, setActiveRoute] = useState<NavRoute>('home');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [firestoreConnected] = useState(true);
  const [firestoreRuleNotice, setFirestoreRuleNotice] = useState<string | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshState = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const data = await apiRequest('/api/me/state', { requireAuth: true });
      if (data.userDoc) {
        setUserDoc(data.userDoc);
        if (data.userDoc.language === 'bn' || data.userDoc.language === 'en') {
          setLanguageState(data.userDoc.language);
        }
      }
      if (data.userProfile) setUserProfile(data.userProfile);
      if (data.wallet) setWallet(data.wallet);
      setBusiness(data.business || null);
      setCreatorProfile(data.creatorProfile || null);
      setUnreadNotifications(data.unreadNotifications || 0);
      setUnreadMessages(data.unreadMessages || 0);
      setFirestoreRuleNotice(null);
    } catch {
      // Fall back silently if server transiently unreachable
    }
  }, []);

  useEffect(() => {
    const onNotice = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) {
        setFirestoreRuleNotice(null);
      }
    };
    window.addEventListener(FIRESTORE_NOTICE_EVENT, onNotice);
    return () => window.removeEventListener(FIRESTORE_NOTICE_EVENT, onNotice);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setLanguage = useCallback(
    (lang: Language) => {
      setLanguageState(lang);
      if (auth.currentUser) {
        apiRequest('/api/profile/update', {
          method: 'POST',
          body: { language: lang },
        }).catch(() => {});
        updateDoc(doc(db, 'users', auth.currentUser.uid), {
          language: lang,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    []
  );

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setUserDoc(null);
        setUserProfile(null);
        setWallet(null);
        setBusiness(null);
        setCreatorProfile(null);
        setUnreadNotifications(0);
        setUnreadMessages(0);
        setActiveRoute((prev) => (prev === 'admin' ? 'admin' : 'home'));
      } else {
        const fallbackUsername = (firebaseUser.email?.split('@')[0] || 'member')
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '')
          .slice(0, 24);
        setUserDoc((prev) =>
          prev?.uid === firebaseUser.uid
            ? prev
            : {
                uid: firebaseUser.uid,
                fullName: firebaseUser.displayName || 'EARNIFY Member',
                username: fallbackUsername || `user_${firebaseUser.uid.slice(0, 6)}`,
                email: firebaseUser.email || '',
                photoURL: '/assets/aistudio/images__1__eafe3a32.jpeg',
                role:
                  firebaseUser.email?.toLowerCase() === ADMIN_EMAIL && firebaseUser.emailVerified
                    ? 'admin'
                    : 'user',
                accountStatus: 'active',
                emailVerified: firebaseUser.emailVerified,
                isVerifiedBadge: false,
                isAdult18Plus: true,
                dateOfBirth: '',
                country: 'Bangladesh',
                language: 'en',
                level: 'Starter',
                referralCode: `ERN-${firebaseUser.uid.slice(0, 6).toUpperCase()}`,
                createdAt: null,
                updatedAt: null,
              }
        );
        refreshState();
      }
    });
    return () => unsubAuth();
  }, [refreshState]);

  const navigate = useCallback(
    (route: NavRoute, taskId?: string) => {
      if (!user && route !== 'home' && route !== 'admin') {
        setAuthModalMode('login');
        showToast(
          language === 'bn'
            ? 'EARNIFY ড্যাশবোর্ড ও ফিচারগুলো ব্যবহার করতে অনুগ্রহ করে লগইন করুন।'
            : 'Please sign in to access EARNIFY workspace features.',
          'info'
        );
        return;
      }
      if (taskId) {
        setSelectedTaskId(taskId);
      }
      setActiveRoute(route);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user, language, showToast]
  );

  const isAdmin =
    Boolean(adminToken) ||
    Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL && user.emailVerified) ||
    userDoc?.role === 'admin';

  return (
    <EarnifyContext.Provider
      value={{
        user,
        authReady,
        userDoc,
        userProfile,
        wallet,
        business,
        creatorProfile,
        isAdmin,
        adminToken,
        setAdminToken,
        language,
        setLanguage,
        t: translations[language],
        theme,
        toggleTheme,
        activeRoute,
        navigate,
        selectedTaskId,
        setSelectedTaskId,
        searchQuery,
        setSearchQuery,
        unreadNotifications,
        unreadMessages,
        authModalMode,
        openAuthModal: (mode) => setAuthModalMode(mode),
        closeAuthModal: () => setAuthModalMode(null),
        showToast,
        refreshState,
        firestoreConnected,
        firestoreRuleNotice,
        setFirestoreRuleNotice,
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </EarnifyContext.Provider>
  );
};

export function useEarnify(): EarnifyContextValue {
  const ctx = useContext(EarnifyContext);
  if (!ctx) {
    throw new Error('useEarnify must be used inside EarnifyProvider');
  }
  return ctx;
}
