import type { Language, NavRoute } from '../types';

export interface TranslationBundle {
  brandName: string;
  tagline: string;
  nav: Record<NavRoute, string>;
  common: {
    signIn: string;
    signUp: string;
    signOut: string;
    save: string;
    cancel: string;
    submit: string;
    apply: string;
    searchPlaceholder: string;
    loading: string;
    verified: string;
    adultOnlyNotice: string;
    currencyLabel: string;
    timezoneLabel: string;
    languageName: string;
    moreMenu: string;
    createPost: string;
    browseTasks: string;
    openStudio: string;
    viewWallet: string;
  };
  dashboard: {
    welcomeBack: string;
    earningsOverview: string;
    totalApproved: string;
    availableBalance: string;
    pendingEarnings: string;
    totalPaid: string;
    activityOverview: string;
    completedTasks: string;
    activeTasks: string;
    submittedTasks: string;
    creatorPosts: string;
    followers: string;
    quickActions: string;
    recentActivities: string;
    recommendedTasks: string;
  };
  compliance: {
    realActivityRule: string;
    withdrawalPolicy: string;
  };
}

export const translations: Record<Language, TranslationBundle> = {
  en: {
    brandName: 'EARNIFY',
    tagline: 'Connect. Create. Work. Earn.',
    nav: {
      home: 'Home',
      monetization: 'Monetization',
      explore: 'Explore',
      feed: 'Social Feed',
      packages: 'Packages',
      tasks: 'Tasks',
      'task-details': 'Task Details',
      creator: 'Creator Studio',
      communities: 'Communities',
      messages: 'Messages',
      notifications: 'Notifications',
      business: 'Business Hub',
      wallet: 'Wallet',
      referrals: 'Referrals',
      profile: 'Profile',
      store: 'Store',
      settings: 'Settings',
      support: 'Support',
      admin: 'Admin Panel',
    },
    common: {
      signIn: 'Sign In',
      signUp: 'Create Account',
      signOut: 'Sign Out',
      save: 'Save Changes',
      cancel: 'Cancel',
      submit: 'Submit',
      apply: 'Apply Now',
      searchPlaceholder: 'Search tasks, creators, posts, hashtags, or communities...',
      loading: 'Loading...',
      verified: 'Verified',
      adultOnlyNotice: 'Earning, business campaigns, and BDT withdrawals require verified 18+ accounts.',
      currencyLabel: 'BDT (৳)',
      timezoneLabel: 'Asia/Dhaka',
      languageName: 'English',
      moreMenu: 'More',
      createPost: 'Create Post',
      browseTasks: 'Browse Tasks',
      openStudio: 'Open Creator Studio',
      viewWallet: 'View Wallet',
    },
    dashboard: {
      welcomeBack: 'Welcome back',
      earningsOverview: 'Earnings Overview',
      totalApproved: 'Total Approved Earnings',
      availableBalance: 'Available Balance',
      pendingEarnings: 'Pending Earnings',
      totalPaid: 'Total Paid Out',
      activityOverview: 'Activity Overview',
      completedTasks: 'Completed Tasks',
      activeTasks: 'Active Tasks',
      submittedTasks: 'Submitted Tasks',
      creatorPosts: 'Creator Posts',
      followers: 'Followers',
      quickActions: 'Quick Actions',
      recentActivities: 'Recent Activities',
      recommendedTasks: 'Recommended Tasks',
    },
    compliance: {
      realActivityRule:
        'All EARNIFY earnings come strictly from verified business tasks, approved creator campaigns, and commercial service agreements—never deposits or automated engagement.',
      withdrawalPolicy:
        'Withdrawals are processed via authorized bKash, Nagad, or Bank Transfer channels after balance verification. Never share your mobile banking PIN or OTP.',
    },
  },
  bn: {
    brandName: 'EARNIFY',
    tagline: 'যুক্ত হোন। তৈরি করুন। কাজ করুন। আয় করুন।',
    nav: {
      home: 'হোম',
      monetization: 'মনিটাইজেশন',
      explore: 'এক্সপ্লোর',
      feed: 'সোশ্যাল ফিড',
      packages: 'প্যাকেজেস',
      tasks: 'টাস্কসমূহ',
      'task-details': 'টাস্কের বিস্তারিত',
      creator: 'ক্রিয়েটর স্টুডিও',
      communities: 'কমিউনিটি',
      messages: 'মেসেজ',
      notifications: 'নোটিফিকেশন',
      business: 'বিজনেস হাব',
      wallet: 'ওয়ালেট',
      referrals: 'রেফারেল',
      profile: 'প্রোফাইল',
      store: 'স্টোর',
      settings: 'সেটিংস',
      support: 'সাপোর্ট',
      admin: 'অ্যাডমিন প্যানেল',
    },
    common: {
      signIn: 'সাইন ইন',
      signUp: 'অ্যাকাউন্ট খুলুন',
      signOut: 'সাইন আউট',
      save: 'সংরক্ষণ করুন',
      cancel: 'বাতিল',
      submit: 'জমা দিন',
      apply: 'আবেদন করুন',
      searchPlaceholder: 'টাস্ক, ক্রিয়েটর, পোস্ট, হ্যাশট্যাগ বা কমিউনিটি খুঁজুন...',
      loading: 'লোড হচ্ছে...',
      verified: 'ভেরিফায়েড',
      adultOnlyNotice: 'আয়, বিজনেস ক্যাম্পেইন এবং টাকা উত্তোলনের জন্য ১৮+ ভেরিফায়েড অ্যাকাউন্ট প্রয়োজন।',
      currencyLabel: 'BDT (৳)',
      timezoneLabel: 'Asia/Dhaka',
      languageName: 'বাংলা',
      moreMenu: 'আরও',
      createPost: 'পোস্ট তৈরি করুন',
      browseTasks: 'টাস্ক দেখুন',
      openStudio: 'ক্রিয়েটর স্টুডিও',
      viewWallet: 'ওয়ালেট দেখুন',
    },
    dashboard: {
      welcomeBack: 'স্বাগতম',
      earningsOverview: 'আয়ের সারসংক্ষেপ',
      totalApproved: 'মোট অনুমোদিত আয়',
      availableBalance: 'উপলব্ধ ব্যালেন্স',
      pendingEarnings: 'অপেক্ষমাণ আয়',
      totalPaid: 'মোট উত্তোলিত',
      activityOverview: 'কার্যক্রমের সারসংক্ষেপ',
      completedTasks: 'সম্পন্ন টাস্ক',
      activeTasks: 'চলমান টাস্ক',
      submittedTasks: 'জমা দেওয়া টাস্ক',
      creatorPosts: 'ক্রিয়েটর পোস্ট',
      followers: 'ফলোয়ার',
      quickActions: 'দ্রুত অ্যাকশন',
      recentActivities: 'সাম্প্রতিক কার্যক্রম',
      recommendedTasks: 'প্রস্তাবিত টাস্ক',
    },
    compliance: {
      realActivityRule:
        'EARNIFY-এর সকল আয় কেবলমাত্র যাচাইকৃত বিজনেস টাস্ক, অনুমোদিত ক্রিয়েটর ক্যাম্পেইন এবং প্রকৃত বাণিজ্যিক সেবার মাধ্যমে অর্জিত হয়।',
      withdrawalPolicy:
        'ব্যালেন্স যাচাইয়ের পর অনুমোদিত বিকাশ, নগদ বা ব্যাংক ট্রান্সফারের মাধ্যমে টাকা উত্তোলন করা হয়। কখনোই পিন বা ওটিপি শেয়ার করবেন না।',
    },
  },
};
