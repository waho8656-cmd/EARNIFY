import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

const PORT = 3000;
const FIREBASE_PROJECT_ID = 'earnging-dbefb';
const BOOTSTRAP_ADMIN_EMAIL = 'rahmangxhd@gmail.com';
const DATA_DIR = path.resolve(process.cwd(), '.earnify-data');
const AVATARS_DIR = path.join(DATA_DIR, 'avatars');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const ADMIN_AUTH_PATH = path.join(DATA_DIR, 'admin-auth.json');
const DEFAULT_AVATAR_URL = '/assets/aistudio/images__1__eafe3a32.jpeg';
const LEGACY_DEFAULT_AVATAR_URL = '/src/assets/images/avatar_creator_bd_1796290128363.jpg';

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: FIREBASE_PROJECT_ID });
const adminAuth = getAuth(adminApp);

interface StoreData {
  users: Record<string, any>;
  userProfiles: Record<string, any>;
  walletAccounts: Record<string, any>;
  creatorProfiles: Record<string, any>;
  creatorApplications: Record<string, any>;
  businesses: Record<string, any>;
  businessEscrowDeposits: any[];
  businessCampaigns: any[];
  tasks: any[];
  taskApplications: any[];
  taskSubmissions: any[];
  taskDisputes: any[];
  posts: any[];
  comments: any[];
  stories: any[];
  reactions: Record<string, { postId: string; uid: string; type: string }>;
  savedPosts: Record<string, { postId: string; uid: string }>;
  following: Record<string, { followerId: string; targetUid: string }>;
  communities: any[];
  communityMembers: Record<string, { communityId: string; uid: string; role: string }>;
  conversations: Record<string, any>;
  messages: Record<string, any[]>;
  notifications: any[];
  financialLedger: any[];
  withdrawalRequests: any[];
  storeOrders: any[];
  monetizationSubscriptions: any[];
  monetizationOrders: any[];
  referralRecords: any[];
  reports: any[];
  supportTickets: any[];
  adminAuditLogs: any[];
  platformSettings: {
    brandName: string;
    tagline: string;
    taskServiceFeePercent: number;
    creatorCampaignFeePercent: number;
    minWithdrawalMinor: number;
    bKashFeePercent: number;
    nagadFeePercent: number;
    bankTransferFlatMinor: number;
    creatorEligibilityMinPosts: number;
    creatorEligibilityMinFollowers: number;
    maintenanceMode: boolean;
    updatedAt: string;
  };
}

interface AdminAuthFile {
  salt: string;
  hash: string;
  claimedAt: string;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(AVATARS_DIR)) {
    fs.mkdirSync(AVATARS_DIR, { recursive: true });
  }
}

function defaultStore(): StoreData {
  return {
    users: {},
    userProfiles: {},
    walletAccounts: {},
    creatorProfiles: {},
    creatorApplications: {},
    businesses: {},
    businessEscrowDeposits: [],
    businessCampaigns: [],
    tasks: [],
    taskApplications: [],
    taskSubmissions: [],
    taskDisputes: [],
    posts: [],
    comments: [],
    stories: [],
    reactions: {},
    savedPosts: {},
    following: {},
    communities: [],
    communityMembers: {},
    conversations: {},
    messages: {},
    notifications: [],
    financialLedger: [],
    withdrawalRequests: [],
    storeOrders: [],
    monetizationSubscriptions: [],
    monetizationOrders: [],
    referralRecords: [],
    reports: [],
    supportTickets: [],
    adminAuditLogs: [],
    platformSettings: {
      brandName: 'EARNIFY',
      tagline: 'Connect. Create. Work. Earn.',
      taskServiceFeePercent: 10,
      creatorCampaignFeePercent: 12,
      minWithdrawalMinor: 10000,
      bKashFeePercent: 1.5,
      nagadFeePercent: 1.5,
      bankTransferFlatMinor: 2500,
      creatorEligibilityMinPosts: 1,
      creatorEligibilityMinFollowers: 0,
      maintenanceMode: false,
      updatedAt: new Date().toISOString(),
    },
  };
}

function readStore(): StoreData {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const initial = defaultStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    return { ...defaultStore(), ...JSON.parse(raw) };
  } catch {
    return defaultStore();
  }
}

function writeStore(data: StoreData) {
  ensureDataDir();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2));
  fs.renameSync(tmpPath, STORE_PATH);
}

function readAdminAuth(): AdminAuthFile | null {
  ensureDataDir();
  if (!fs.existsSync(ADMIN_AUTH_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(ADMIN_AUTH_PATH, 'utf-8')) as AdminAuthFile;
  } catch {
    return null;
  }
}

function cleanText(val: unknown, maxLen = 1000): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function safeUrl(val: unknown): string {
  if (typeof val !== 'string' || !val.trim()) return '';
  try {
    const parsed = new URL(val.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

function signAdminToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: expiresAt })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `admin_v1.${payload}.${sig}`, expiresAt };
}

function verifyAdminToken(token: string): boolean {
  if (!token || !token.startsWith('admin_v1.')) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [, payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role: string;
      exp: number;
    };
    return decoded.role === 'admin' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function verifyPasscodeMatch(input: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
}

async function requireFirebaseAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

async function requireAdminAccess(req: AuthRequest, res: Response, next: NextFunction) {
  const adminTokenHeader = (req.headers['x-admin-token'] as string) || '';
  if (verifyAdminToken(adminTokenHeader)) {
    next();
    return;
  }
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (verifyAdminToken(bearer)) {
    next();
    return;
  }
  if (bearer) {
    try {
      const decoded = await adminAuth.verifyIdToken(bearer);
      if (
        decoded.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL &&
        decoded.email_verified === true
      ) {
        req.firebaseUser = decoded;
        next();
        return;
      }
    } catch {
      // fall through
    }
  }
  res.status(403).json({ error: 'Admin verification required.' });
}

function ensureUserRecords(store: StoreData, decoded: DecodedIdToken) {
  const uid = decoded.uid;
  const email = decoded.email || '';
  const now = new Date().toISOString();
  const fallbackUsername = (email.split('@')[0] || `user_${uid.slice(0, 6)}`)
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 24);
  const isBootstrapAdmin =
    email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && decoded.email_verified === true;

  if (!store.users[uid]) {
    store.users[uid] = {
      uid,
      fullName: cleanText(decoded.name || email.split('@')[0] || 'EARNIFY Member', 80),
      username: fallbackUsername || `user_${uid.slice(0, 6)}`,
      email,
      photoURL: DEFAULT_AVATAR_URL,
      role: isBootstrapAdmin ? 'admin' : 'user',
      accountStatus: 'active',
      emailVerified: Boolean(decoded.email_verified),
      isVerifiedBadge: false,
      isAdult18Plus: true,
      dateOfBirth: '',
      country: 'Bangladesh',
      language: 'en',
      level: 'Starter',
      referralCode: `ERN-${uid.slice(0, 6).toUpperCase()}`,
      createdAt: now,
      updatedAt: now,
    };
  } else {
    store.users[uid].emailVerified = Boolean(decoded.email_verified);
    if (!store.users[uid].photoURL || store.users[uid].photoURL === LEGACY_DEFAULT_AVATAR_URL) {
      store.users[uid].photoURL = DEFAULT_AVATAR_URL;
    }
    if (isBootstrapAdmin) store.users[uid].role = 'admin';
  }

  if (!store.userProfiles[uid]) {
    const u = store.users[uid];
    store.userProfiles[uid] = {
      uid,
      fullName: u.fullName,
      username: u.username,
      photoURL: u.photoURL,
      bio: '',
      skills: [],
      district: 'Dhaka',
      role: u.role,
      isVerifiedBadge: false,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      completedTasksCount: 0,
      level: 'Starter',
      updatedAt: now,
    };
  }

  if (!store.walletAccounts[uid]) {
    store.walletAccounts[uid] = {
      uid,
      currency: 'BDT',
      availableBalanceMinor: 0,
      pendingBalanceMinor: 0,
      totalEarnedMinor: 0,
      totalWithdrawnMinor: 0,
      taskEarningsMinor: 0,
      creatorEarningsMinor: 0,
      campaignEarningsMinor: 0,
      referralEarningsMinor: 0,
      updatedAt: now,
    };
  }

  if (!store.creatorProfiles[uid]) {
    store.creatorProfiles[uid] = {
      uid,
      displayName: store.users[uid].fullName,
      niche: 'Digital Creator',
      monetizationStatus: 'Not Applied',
      originalPostsCount: 0,
      followersCount: store.userProfiles[uid].followersCount || 0,
      eligibleRevenueMinor: 0,
      policyCompliant: true,
      updatedAt: now,
    };
  }
}

function verifyAvatarMagicBytes(ext: string, buf: Buffer): boolean {
  if (buf.length < 12) return false;
  if (ext === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === 'png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === 'webp') {
    return (
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    );
  }
  return false;
}

function propagateUserPhoto(store: StoreData, uid: string, photoURL: string) {
  if (store.users[uid]) store.users[uid].photoURL = photoURL;
  if (store.userProfiles[uid]) store.userProfiles[uid].photoURL = photoURL;
  store.posts.forEach((p) => {
    if (p.authorId === uid) p.authorPhotoURL = photoURL;
  });
  store.comments.forEach((c) => {
    if (c.authorId === uid) c.authorPhotoURL = photoURL;
  });
  store.stories.forEach((s) => {
    if (s.authorId === uid) s.authorPhotoURL = photoURL;
  });
  Object.values(store.conversations).forEach((conv: any) => {
    if (conv.participantPhotos && conv.participantIds?.includes(uid)) {
      conv.participantPhotos[uid] = photoURL;
    }
  });
}

async function startServer() {
  ensureDataDir();
  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use('/api/avatars', express.static(AVATARS_DIR, { maxAge: '7d' }));

  // Public catalog feed (never leaks private user fields)
  app.get('/api/public/feed', (_req, res) => {
    const store = readStore();
    const nowMs = Date.now();
    const stories = store.stories.filter((s) => new Date(s.expiresAt).getTime() > nowMs);
    res.json({
      tasks: store.tasks.filter((t) => t.status === 'Published'),
      posts: store.posts.filter((p) => p.privacy === 'public' && !p.isHidden),
      communities: store.communities.filter((c) => c.privacy === 'public'),
      creators: Object.values(store.userProfiles),
      stories,
      settings: store.platformSettings,
    });
  });

  // Hydrate authenticated user state
  app.get('/api/me/state', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    writeStore(store);

    const myLedger = store.financialLedger.filter((l) => l.uid === uid);
    const myWithdrawals = store.withdrawalRequests.filter((w) => w.uid === uid);
    const myNotifications = store.notifications.filter((n) => n.uid === uid);
    const unreadNotifications = myNotifications.filter((n) => !n.isRead).length;
    const myConversations = Object.values(store.conversations).filter((c: any) =>
      c.participantIds?.includes(uid)
    );
    const unreadMessages = myConversations.reduce(
      (sum: number, c: any) => sum + (c.unreadCounts?.[uid] || 0),
      0
    );

    const joinedCommunityIds = Object.values(store.communityMembers)
      .filter((m) => m.uid === uid)
      .map((m) => m.communityId);
    const savedPostIds = Object.values(store.savedPosts)
      .filter((s) => s.uid === uid)
      .map((s) => s.postId);
    const followingIds = Object.values(store.following)
      .filter((f) => f.followerId === uid)
      .map((f) => f.targetUid);
    const myReactions: Record<string, string> = {};
    Object.values(store.reactions)
      .filter((r) => r.uid === uid)
      .forEach((r) => {
        myReactions[r.postId] = r.type;
      });

    res.json({
      userDoc: store.users[uid],
      userProfile: store.userProfiles[uid],
      wallet: store.walletAccounts[uid],
      creatorProfile: store.creatorProfiles[uid],
      business: store.businesses[uid] || null,
      businessEscrowDeposits: store.businessEscrowDeposits.filter((d) => d.businessId === uid),
      ledger: myLedger,
      withdrawals: myWithdrawals,
      notifications: myNotifications,
      unreadNotifications,
      unreadMessages,
      conversations: myConversations,
      myApplications: store.taskApplications.filter((a) => a.applicantId === uid),
      mySubmissions: store.taskSubmissions.filter((s) => s.workerId === uid),
      myTasks: store.tasks.filter((t) => t.businessId === uid),
      businessApplications: store.taskApplications.filter((a) => a.businessId === uid),
      businessSubmissions: store.taskSubmissions.filter((s) => s.businessId === uid),
      myPosts: store.posts.filter((p) => p.authorId === uid),
      joinedCommunityIds,
      savedPostIds,
      followingIds,
      myReactions,
      storeOrders: (store.storeOrders || []).filter((o) => o.uid === uid),
      monetizationSubscriptions: (store.monetizationSubscriptions || []).filter((s) => s.uid === uid),
      monetizationOrders: (store.monetizationOrders || []).filter((o) => o.uid === uid),
      referralRecords: store.referralRecords.filter((r) => r.referrerUid === uid),
    });
  });

  // Profile & preferences
  app.post('/api/profile/update', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const now = new Date().toISOString();

    if (typeof req.body.fullName === 'string' && req.body.fullName.trim()) {
      const name = cleanText(req.body.fullName, 80);
      store.users[uid].fullName = name;
      store.userProfiles[uid].fullName = name;
    }
    if (typeof req.body.bio === 'string') {
      store.userProfiles[uid].bio = cleanText(req.body.bio, 300);
    }
    if (typeof req.body.district === 'string') {
      store.userProfiles[uid].district = cleanText(req.body.district, 40) || 'Dhaka';
    }
    if (Array.isArray(req.body.skills)) {
      store.userProfiles[uid].skills = req.body.skills
        .map((s: unknown) => cleanText(s, 30))
        .filter(Boolean)
        .slice(0, 10);
    }
    if (typeof req.body.photoURL === 'string' && req.body.photoURL.trim()) {
      const rawUrl = req.body.photoURL.trim();
      const url =
        rawUrl.startsWith('/api/avatars/') || rawUrl.startsWith('/assets/aistudio/')
          ? cleanText(rawUrl, 300)
          : safeUrl(rawUrl) || DEFAULT_AVATAR_URL;
      propagateUserPhoto(store, uid, url);
    }
    if (req.body.language === 'en' || req.body.language === 'bn') {
      store.users[uid].language = req.body.language;
    }
    store.users[uid].updatedAt = now;
    store.userProfiles[uid].updatedAt = now;
    writeStore(store);
    res.json({ userDoc: store.users[uid], userProfile: store.userProfiles[uid] });
  });

  app.post('/api/profile/avatar', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const now = new Date().toISOString();

    if (req.body.resetDefault === true) {
      propagateUserPhoto(store, uid, DEFAULT_AVATAR_URL);
      store.users[uid].updatedAt = now;
      store.userProfiles[uid].updatedAt = now;
      writeStore(store);
      res.json({ photoURL: DEFAULT_AVATAR_URL, userDoc: store.users[uid], userProfile: store.userProfiles[uid] });
      return;
    }

    const dataUrl = typeof req.body.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Please select a valid JPEG, PNG, or WebP image.' });
      return;
    }

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length === 0 || buf.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Avatar image must be 2 MB or smaller.' });
      return;
    }
    if (!verifyAvatarMagicBytes(ext, buf)) {
      res.status(400).json({ error: 'Invalid image file signature.' });
      return;
    }

    ensureDataDir();
    const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'user';
    try {
      const existingFiles = fs.readdirSync(AVATARS_DIR);
      for (const file of existingFiles) {
        if (file.startsWith(`avatar_${safeUid}_`)) {
          fs.unlinkSync(path.join(AVATARS_DIR, file));
        }
      }
    } catch {
      // non-fatal cleanup
    }

    const filename = `avatar_${safeUid}_${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(AVATARS_DIR, filename), buf);
    const photoURL = `/api/avatars/${filename}`;
    propagateUserPhoto(store, uid, photoURL);
    store.users[uid].updatedAt = now;
    store.userProfiles[uid].updatedAt = now;
    writeStore(store);
    res.json({ photoURL, userDoc: store.users[uid], userProfile: store.userProfiles[uid] });
  });

  // Posts, reactions, comments, stories
  app.post('/api/posts', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const u = store.users[uid];
    const now = new Date().toISOString();
    const content = cleanText(req.body.content, 2000);
    const mediaUrls = Array.isArray(req.body.mediaUrls)
      ? req.body.mediaUrls.filter((x: unknown) => typeof x === 'string').slice(0, 4)
      : [];
    const linkUrl = safeUrl(req.body.linkUrl);
    if (!content && mediaUrls.length === 0 && !linkUrl) {
      res.status(400).json({ error: 'Write something or attach media before publishing.' });
      return;
    }
    const hashtags = Array.from(
      new Set((content.match(/#[a-zA-Z0-9_]+/g) || []).map((t) => t.toLowerCase()))
    ).slice(0, 10);

    const post = {
      id: makeId('post'),
      authorId: uid,
      authorName: u.fullName,
      authorUsername: u.username,
      authorPhotoURL: u.photoURL,
      authorVerified: Boolean(u.isVerifiedBadge),
      type: req.body.type || 'text',
      content,
      mediaUrls,
      linkUrl,
      linkTitle: cleanText(req.body.linkTitle, 140),
      hashtags,
      privacy: req.body.privacy === 'followers' ? 'followers' : 'public',
      reactionCounts: { like: 0, love: 0, haha: 0, wow: 0, sad: 0, support: 0 },
      totalReactions: 0,
      commentsCount: 0,
      sharesCount: 0,
      viewsCount: 0,
      isHidden: false,
      createdAt: now,
      updatedAt: now,
    };
    store.posts.unshift(post);
    store.userProfiles[uid].postsCount = (store.userProfiles[uid].postsCount || 0) + 1;

    let monetizationRewardMinor = 0;
    let activeSubscription: any = null;
    if (Array.isArray(store.monetizationSubscriptions)) {
      activeSubscription = store.monetizationSubscriptions.find(
        (s) => s.uid === uid && s.status === 'Active' && (s.earnedMinor || 0) < (s.maxReturnMinor || 0)
      );
      if (activeSubscription) {
        const remaining = activeSubscription.maxReturnMinor - (activeSubscription.earnedMinor || 0);
        monetizationRewardMinor = Math.min(activeSubscription.rewardPerPostMinor || 0, remaining);
        if (monetizationRewardMinor > 0) {
          const wallet = store.walletAccounts[uid];
          wallet.availableBalanceMinor = (wallet.availableBalanceMinor || 0) + monetizationRewardMinor;
          wallet.totalEarnedMinor = (wallet.totalEarnedMinor || 0) + monetizationRewardMinor;
          wallet.updatedAt = now;

          activeSubscription.earnedMinor = (activeSubscription.earnedMinor || 0) + monetizationRewardMinor;
          activeSubscription.postsCount = (activeSubscription.postsCount || 0) + 1;
          activeSubscription.updatedAt = now;
          if (activeSubscription.earnedMinor >= activeSubscription.maxReturnMinor) {
            activeSubscription.status = 'Completed';
          }

          const ledgerId = makeId('tx_mono');
          store.financialLedger.unshift({
            transactionId: ledgerId,
            uid,
            amountMinor: monetizationRewardMinor,
            currency: 'BDT',
            type: 'Creator Monetization',
            referenceId: post.id,
            description: `Post monetization reward (${activeSubscription.packageName})`,
            status: 'Verified',
            idempotencyKey: ledgerId,
            createdAt: now,
            verifiedAt: now,
          });
          store.notifications.unshift({
            id: makeId('notif'),
            uid,
            type: 'Payment Update',
            title:
              activeSubscription.status === 'Completed'
                ? 'Monetization Package Completed!'
                : 'Post Monetization Earned',
            body: `৳${(monetizationRewardMinor / 100).toFixed(2)} credited to your wallet from your post.`,
            isRead: false,
            linkRoute: 'wallet',
            createdAt: now,
          });
        }
      }
    }

    writeStore(store);
    res.status(201).json({
      post,
      monetizationRewardMinor,
      wallet: store.walletAccounts[uid],
      subscription: activeSubscription,
    });
  });

  app.post('/api/posts/:id/edit', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (post.authorId !== uid) {
      res.status(403).json({ error: 'Only the author can edit this post.' });
      return;
    }
    post.content = cleanText(req.body.content, 2000);
    post.updatedAt = new Date().toISOString();
    writeStore(store);
    res.json({ post });
  });

  app.delete('/api/posts/:id', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const idx = store.posts.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (store.posts[idx].authorId !== uid) {
      res.status(403).json({ error: 'Only the author can delete this post.' });
      return;
    }
    store.posts.splice(idx, 1);
    writeStore(store);
    res.json({ ok: true });
  });

  app.post('/api/posts/:id/react', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const type = String(req.body.type || 'like');
    const valid = ['like', 'love', 'haha', 'wow', 'sad', 'support'];
    if (!valid.includes(type)) {
      res.status(400).json({ error: 'Invalid reaction type.' });
      return;
    }
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const key = `${post.id}_${uid}`;
    const current = store.reactions[key]?.type;
    if (current === type) {
      delete store.reactions[key];
      post.reactionCounts[type] = Math.max(0, (post.reactionCounts[type] || 1) - 1);
      post.totalReactions = Math.max(0, (post.totalReactions || 1) - 1);
    } else {
      if (current) {
        post.reactionCounts[current] = Math.max(0, (post.reactionCounts[current] || 1) - 1);
      } else {
        post.totalReactions = (post.totalReactions || 0) + 1;
      }
      post.reactionCounts[type] = (post.reactionCounts[type] || 0) + 1;
      store.reactions[key] = { postId: post.id, uid, type };
      if (post.authorId !== uid) {
        store.notifications.unshift({
          id: makeId('notif'),
          uid: post.authorId,
          type: 'Post Reaction',
          title: `${store.users[uid].fullName} reacted to your post`,
          body: `Reacted with ${type} on your EARNIFY post.`,
          isRead: false,
          linkRoute: 'feed',
          createdAt: new Date().toISOString(),
        });
      }
    }
    writeStore(store);
    res.json({ post, activeReaction: store.reactions[key]?.type || null });
  });

  app.post('/api/posts/:id/save', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const key = `${req.params.id}_${uid}`;
    let saved = false;
    if (store.savedPosts[key]) {
      delete store.savedPosts[key];
    } else {
      store.savedPosts[key] = { postId: req.params.id, uid };
      saved = true;
    }
    writeStore(store);
    res.json({ saved });
  });

  app.get('/api/posts/:id/comments', (req, res) => {
    const store = readStore();
    const items = store.comments.filter((c) => c.postId === req.params.id);
    res.json({ comments: items });
  });

  app.post('/api/posts/:id/comments', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const content = cleanText(req.body.content, 800);
    if (!content) {
      res.status(400).json({ error: 'Comment cannot be empty.' });
      return;
    }
    const u = store.users[uid];
    const now = new Date().toISOString();
    const comment = {
      id: makeId('cmt'),
      postId: post.id,
      authorId: uid,
      authorName: u.fullName,
      authorUsername: u.username,
      authorPhotoURL: u.photoURL,
      content,
      parentCommentId: req.body.parentCommentId || null,
      createdAt: now,
      updatedAt: now,
    };
    store.comments.push(comment);
    post.commentsCount = (post.commentsCount || 0) + 1;
    if (post.authorId !== uid) {
      store.notifications.unshift({
        id: makeId('notif'),
        uid: post.authorId,
        type: 'New Comment',
        title: `${u.fullName} commented on your post`,
        body: content.slice(0, 120),
        isRead: false,
        linkRoute: 'feed',
        createdAt: now,
      });
    }
    writeStore(store);
    res.status(201).json({ comment });
  });

  app.post('/api/users/:targetUid/follow', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const targetUid = req.params.targetUid;
    if (uid === targetUid) {
      res.status(400).json({ error: 'Cannot follow yourself.' });
      return;
    }
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const key = `${uid}_${targetUid}`;
    let following = false;
    if (store.following[key]) {
      delete store.following[key];
      if (store.userProfiles[targetUid]) {
        store.userProfiles[targetUid].followersCount = Math.max(
          0,
          (store.userProfiles[targetUid].followersCount || 1) - 1
        );
      }
      store.userProfiles[uid].followingCount = Math.max(
        0,
        (store.userProfiles[uid].followingCount || 1) - 1
      );
    } else {
      store.following[key] = { followerId: uid, targetUid };
      following = true;
      if (store.userProfiles[targetUid]) {
        store.userProfiles[targetUid].followersCount =
          (store.userProfiles[targetUid].followersCount || 0) + 1;
      }
      store.userProfiles[uid].followingCount = (store.userProfiles[uid].followingCount || 0) + 1;
      store.notifications.unshift({
        id: makeId('notif'),
        uid: targetUid,
        type: 'New Follower',
        title: `${store.users[uid].fullName} started following you`,
        body: `@${store.users[uid].username} is now following your EARNIFY profile.`,
        isRead: false,
        linkRoute: 'profile',
        createdAt: new Date().toISOString(),
      });
    }
    writeStore(store);
    res.json({ following });
  });

  app.post('/api/stories', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const u = store.users[uid];
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
    const story = {
      id: makeId('story'),
      authorId: uid,
      authorName: u.fullName,
      authorUsername: u.username,
      authorPhotoURL: u.photoURL,
      mediaType: req.body.mediaType === 'video' ? 'video' : 'image',
      mediaUrl: safeUrl(req.body.mediaUrl) || '/src/assets/images/community_dhaka_hub_1796290127077.jpg',
      caption: cleanText(req.body.caption, 220),
      privacy: 'public',
      reactionCount: 0,
      expiresAt,
      createdAt: now.toISOString(),
    };
    store.stories.unshift(story);
    writeStore(store);
    res.status(201).json({ story });
  });

  app.delete('/api/stories/:id', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const idx = store.stories.findIndex((s) => s.id === req.params.id && s.authorId === uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Story not found.' });
      return;
    }
    store.stories.splice(idx, 1);
    writeStore(store);
    res.json({ ok: true });
  });

  app.post('/api/stories/:id/react', requireFirebaseAuth, (req: AuthRequest, res) => {
    const store = readStore();
    const st = store.stories.find((s) => s.id === req.params.id);
    if (!st) {
      res.status(404).json({ error: 'Story not found.' });
      return;
    }
    st.reactionCount = (st.reactionCount || 0) + 1;
    writeStore(store);
    res.json({ story: st });
  });

  // Communities
  app.post('/api/communities', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const name = cleanText(req.body.name, 80);
    if (!name) {
      res.status(400).json({ error: 'Community name is required.' });
      return;
    }
    const cm = {
      id: makeId('comm'),
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40),
      description: cleanText(req.body.description, 400),
      category: cleanText(req.body.category, 60) || 'Creators & Freelancers',
      privacy: req.body.privacy === 'private' ? 'private' : 'public',
      coverUrl: '/src/assets/images/community_dhaka_hub_1796290127077.jpg',
      rules: Array.isArray(req.body.rules)
        ? req.body.rules.map((r: unknown) => cleanText(r, 120)).filter(Boolean).slice(0, 8)
        : [],
      creatorId: uid,
      membersCount: 1,
      createdAt: new Date().toISOString(),
    };
    store.communities.unshift(cm);
    store.communityMembers[`${cm.id}_${uid}`] = { communityId: cm.id, uid, role: 'moderator' };
    writeStore(store);
    res.status(201).json({ community: cm });
  });

  app.post('/api/communities/:id/toggle', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const cm = store.communities.find((c) => c.id === req.params.id);
    if (!cm) {
      res.status(404).json({ error: 'Community not found.' });
      return;
    }
    const key = `${cm.id}_${uid}`;
    let joined = false;
    if (store.communityMembers[key]) {
      delete store.communityMembers[key];
      cm.membersCount = Math.max(0, (cm.membersCount || 1) - 1);
    } else {
      store.communityMembers[key] = { communityId: cm.id, uid, role: 'member' };
      cm.membersCount = (cm.membersCount || 0) + 1;
      joined = true;
    }
    writeStore(store);
    res.json({ joined, community: cm });
  });

  // Creator Studio
  app.post('/api/creator/apply', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const u = store.users[uid];
    if (!u.isAdult18Plus) {
      res.status(400).json({ error: 'Creator monetization requires an 18+ account.' });
      return;
    }
    const postsCount = store.posts.filter((p) => p.authorId === uid).length;
    if (postsCount < store.platformSettings.creatorEligibilityMinPosts) {
      res.status(400).json({
        error: `Publish at least ${store.platformSettings.creatorEligibilityMinPosts} original post before applying.`,
      });
      return;
    }
    const now = new Date().toISOString();
    const niche = cleanText(req.body.niche, 80) || 'Digital Creator';
    const appRecord = {
      id: uid,
      uid,
      fullName: u.fullName,
      username: u.username,
      niche,
      originalPostsCount: postsCount,
      followersCount: store.userProfiles[uid].followersCount || 0,
      sampleWorkNote: cleanText(req.body.sampleWorkNote, 500),
      status: 'Pending Review',
      createdAt: now,
    };
    store.creatorApplications[uid] = appRecord;
    store.creatorProfiles[uid] = {
      ...store.creatorProfiles[uid],
      niche,
      monetizationStatus: 'Pending Review',
      originalPostsCount: postsCount,
      updatedAt: now,
    };
    writeStore(store);
    res.json({ creatorProfile: store.creatorProfiles[uid], application: appRecord });
  });

  // Business Hub & Commercial Escrow Deposit
  app.post('/api/business/register', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    if (!store.users[uid].isAdult18Plus) {
      res.status(400).json({ error: 'Business registration requires an 18+ account.' });
      return;
    }
    const businessName = cleanText(req.body.businessName, 100);
    if (!businessName) {
      res.status(400).json({ error: 'Business name is required.' });
      return;
    }
    const now = new Date().toISOString();
    const existing = store.businesses[uid];
    store.businesses[uid] = {
      id: uid,
      ownerId: uid,
      businessName,
      industry: cleanText(req.body.industry, 80) || 'E-Commerce & Retail',
      district: cleanText(req.body.district, 60) || 'Dhaka',
      tradeLicenseOrRegistration: cleanText(req.body.tradeLicenseOrRegistration, 80),
      description: cleanText(req.body.description, 500),
      escrowBalanceMinor: existing?.escrowBalanceMinor || 0,
      verificationStatus: existing?.verificationStatus || 'Pending',
      subscriptionPlan: existing?.subscriptionPlan || 'Standard',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    store.users[uid].role = 'business';
    store.userProfiles[uid].role = 'business';
    writeStore(store);
    res.json({ business: store.businesses[uid] });
  });

  app.post('/api/business/fund-escrow', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);

    const amountMinor = Math.round(Number(req.body.amountMinor) || 0);
    if (!Number.isFinite(amountMinor) || amountMinor < 10000 || amountMinor > 100000000) {
      res.status(400).json({ error: 'Commercial escrow deposit must be between ৳100.00 and ৳1,000,000.00.' });
      return;
    }
    const channel = ['bKash Merchant', 'Nagad Commercial', 'Bank Escrow'].includes(req.body.channel)
      ? req.body.channel
      : 'bKash Merchant';
    const reference = cleanText(req.body.reference, 80);
    if (!reference) {
      res.status(400).json({ error: 'Please provide a payment reference or invoice ID.' });
      return;
    }

    const now = new Date().toISOString();
    if (!store.businesses[uid]) {
      const quickName = cleanText(req.body.businessName, 100) || `${store.users[uid].fullName} Studio`;
      store.businesses[uid] = {
        id: uid,
        ownerId: uid,
        businessName: quickName,
        industry: 'Digital Services & Commerce',
        district: 'Dhaka',
        tradeLicenseOrRegistration: '',
        description: 'Registered commercial campaign advertiser on EARNIFY.',
        escrowBalanceMinor: 0,
        verificationStatus: 'Pending',
        subscriptionPlan: 'Standard',
        createdAt: now,
        updatedAt: now,
      };
    }

    const biz = store.businesses[uid];
    biz.escrowBalanceMinor = (biz.escrowBalanceMinor || 0) + amountMinor;
    biz.updatedAt = now;

    const depositEntry = {
      id: makeId('escrow'),
      businessId: uid,
      businessName: biz.businessName,
      channel,
      reference,
      amountMinor,
      currency: 'BDT',
      status: 'Escrow Funded',
      createdAt: now,
    };
    store.businessEscrowDeposits.unshift(depositEntry);
    store.notifications.unshift({
      id: makeId('notif'),
      uid,
      type: 'Campaign Update',
      title: `Business Escrow Funded: ৳${(amountMinor / 100).toFixed(2)}`,
      body: `Commercial campaign escrow funded via ${channel} (Ref: ${reference}).`,
      isRead: false,
      linkRoute: 'business',
      createdAt: now,
    });

    writeStore(store);
    res.json({ business: biz, deposit: depositEntry });
  });

  app.post('/api/business/campaigns', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const biz = store.businesses[uid];
    if (!biz) {
      res.status(400).json({ error: 'Register your business profile first.' });
      return;
    }
    const title = cleanText(req.body.title, 120);
    const description = cleanText(req.body.description, 1200);
    const workersCount = Math.round(Number(req.body.workersCount) || 0);
    const paymentPerTaskMinor = Math.round(Number(req.body.paymentPerTaskMinor) || 0);
    if (!title || !description || workersCount < 1 || workersCount > 500 || paymentPerTaskMinor < 2000) {
      res.status(400).json({ error: 'Valid title, description, at least 1 worker, and min ৳20.00/task required.' });
      return;
    }

    const workerBudgetMinor = workersCount * paymentPerTaskMinor;
    const feePct = store.platformSettings.taskServiceFeePercent || 10;
    const serviceFeeMinor = Math.round(workerBudgetMinor * (feePct / 100));
    const totalEscrowNeeded = workerBudgetMinor + serviceFeeMinor;

    if ((biz.escrowBalanceMinor || 0) < totalEscrowNeeded) {
      res.status(400).json({
        error: `Insufficient Business Escrow balance (need ৳${(totalEscrowNeeded / 100).toFixed(2)}, available ৳${((biz.escrowBalanceMinor || 0) / 100).toFixed(2)}). Please deposit campaign escrow funds first.`,
      });
      return;
    }

    biz.escrowBalanceMinor -= totalEscrowNeeded;
    const now = new Date().toISOString();
    const campaignId = makeId('camp');
    const campaign = {
      id: campaignId,
      businessId: uid,
      businessName: biz.businessName,
      title,
      category: cleanText(req.body.category, 60) || 'Graphic Design',
      totalBudgetMinor: totalEscrowNeeded,
      serviceFeeMinor,
      workersCount,
      paymentPerTaskMinor,
      fundingVerified: true,
      status: 'Published',
      createdAt: now,
    };
    const task = {
      id: makeId('task'),
      campaignId,
      businessId: uid,
      businessName: biz.businessName,
      businessVerified: biz.verificationStatus === 'Verified',
      title,
      description,
      category: campaign.category,
      requiredSkills: Array.isArray(req.body.requiredSkills)
        ? req.body.requiredSkills.map((s: unknown) => cleanText(s, 30)).filter(Boolean).slice(0, 8)
        : [],
      totalBudgetMinor: workerBudgetMinor,
      paymentPerTaskMinor,
      platformFeeMinor: serviceFeeMinor,
      deadline: cleanText(req.body.deadline, 30) || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      totalSlots: workersCount,
      availableSlots: workersCount,
      submissionRequirements: cleanText(req.body.submissionRequirements, 600),
      rules: 'Original human work only. Approved payment cannot be altered retroactively.',
      status: 'Published',
      fundingVerified: true,
      createdAt: now,
      updatedAt: now,
    };

    store.businessCampaigns.unshift(campaign);
    store.tasks.unshift(task);
    writeStore(store);
    res.status(201).json({ business: biz, campaign, task });
  });

  app.post('/api/business/applications/:id/assign', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const application = store.taskApplications.find((a) => a.id === req.params.id);
    if (!application || application.businessId !== uid) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (application.status === 'Assigned') {
      res.json({ application });
      return;
    }
    const task = store.tasks.find((t) => t.id === application.taskId);
    if (task && task.availableSlots <= 0) {
      res.status(400).json({ error: 'No remaining slots on this task.' });
      return;
    }
    application.status = 'Assigned';
    if (task) task.availableSlots = Math.max(0, task.availableSlots - 1);
    store.notifications.unshift({
      id: makeId('notif'),
      uid: application.applicantId,
      type: 'Task Assignment',
      title: `Assigned: ${application.taskTitle}`,
      body: 'You have been selected! Open Task Details to submit your completed work.',
      isRead: false,
      linkRoute: 'tasks',
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    res.json({ application });
  });

  app.post('/api/business/submissions/:id/review', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const sub = store.taskSubmissions.find((s) => s.id === req.params.id);
    if (!sub || sub.businessId !== uid) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    if (sub.status === 'Approved' || sub.status === 'Paid') {
      res.status(400).json({ error: 'Submission already approved.' });
      return;
    }
    const decision = req.body.decision === 'Rejected' ? 'Rejected' : 'Approved';
    const now = new Date().toISOString();

    if (decision === 'Rejected') {
      sub.status = 'Rejected';
      sub.rejectionReason = cleanText(req.body.rejectionReason, 300) || 'Did not meet submission brief.';
      sub.reviewedAt = now;
      store.notifications.unshift({
        id: makeId('notif'),
        uid: sub.workerId,
        type: 'Task Rejection',
        title: `Submission rejected: ${sub.taskTitle}`,
        body: sub.rejectionReason,
        isRead: false,
        linkRoute: 'tasks',
        createdAt: now,
      });
    } else {
      sub.status = 'Approved';
      sub.reviewedAt = now;
      if (!store.walletAccounts[sub.workerId]) {
        store.walletAccounts[sub.workerId] = {
          uid: sub.workerId,
          currency: 'BDT',
          availableBalanceMinor: 0,
          pendingBalanceMinor: 0,
          totalEarnedMinor: 0,
          totalWithdrawnMinor: 0,
          taskEarningsMinor: 0,
          creatorEarningsMinor: 0,
          campaignEarningsMinor: 0,
          referralEarningsMinor: 0,
          updatedAt: now,
        };
      }
      const w = store.walletAccounts[sub.workerId];
      w.availableBalanceMinor += sub.paymentMinor;
      w.totalEarnedMinor += sub.paymentMinor;
      w.taskEarningsMinor += sub.paymentMinor;
      w.updatedAt = now;

      if (store.userProfiles[sub.workerId]) {
        store.userProfiles[sub.workerId].completedTasksCount =
          (store.userProfiles[sub.workerId].completedTasksCount || 0) + 1;
      }

      const ledgerId = makeId('tx_task');
      store.financialLedger.unshift({
        transactionId: ledgerId,
        uid: sub.workerId,
        amountMinor: sub.paymentMinor,
        currency: 'BDT',
        type: 'Task Payment',
        referenceId: sub.id,
        description: `Approved task completion: ${sub.taskTitle}`,
        status: 'Verified',
        idempotencyKey: ledgerId,
        createdAt: now,
        verifiedAt: now,
      });

      store.notifications.unshift({
        id: makeId('notif'),
        uid: sub.workerId,
        type: 'Task Approval',
        title: `Payment approved: ৳${(sub.paymentMinor / 100).toFixed(2)}`,
        body: `Your submission for "${sub.taskTitle}" was approved and credited to your BDT wallet.`,
        isRead: false,
        linkRoute: 'wallet',
        createdAt: now,
      });
    }

    writeStore(store);
    res.json({ submission: sub });
  });

  // Tasks & Worker Actions
  app.get('/api/tasks/:id', (req, res) => {
    const store = readStore();
    const task = store.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    res.json({ task });
  });

  app.post('/api/tasks/:id/apply', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const task = store.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    if (!store.users[uid].isAdult18Plus) {
      res.status(400).json({ error: 'Paid tasks require an 18+ account.' });
      return;
    }
    if (task.availableSlots <= 0) {
      res.status(400).json({ error: 'All slots on this task are filled.' });
      return;
    }
    const appId = `${task.id}_${uid}`;
    const existing = store.taskApplications.find((a) => a.id === appId);
    if (existing) {
      res.json({ application: existing });
      return;
    }
    const u = store.users[uid];
    const now = new Date().toISOString();
    const application = {
      id: appId,
      taskId: task.id,
      taskTitle: task.title,
      applicantId: uid,
      applicantName: u.fullName,
      applicantUsername: u.username,
      businessId: task.businessId,
      coverNote: cleanText(req.body.coverNote, 600),
      portfolioUrl: safeUrl(req.body.portfolioUrl),
      status: 'Applied',
      createdAt: now,
    };
    store.taskApplications.unshift(application);
    store.notifications.unshift({
      id: makeId('notif'),
      uid: task.businessId,
      type: 'Campaign Update',
      title: `New application for ${task.title}`,
      body: `${u.fullName} (@${u.username}) applied to your task.`,
      isRead: false,
      linkRoute: 'business',
      createdAt: now,
    });
    writeStore(store);
    res.status(201).json({ application });
  });

  app.post('/api/tasks/:id/submit', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const task = store.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    const subId = `${task.id}_${uid}`;
    const existing = store.taskSubmissions.find((s) => s.id === subId);
    if (existing) {
      res.status(400).json({ error: 'Duplicate submission blocked: already submitted for this task.' });
      return;
    }
    const now = new Date().toISOString();
    const submission = {
      id: subId,
      taskId: task.id,
      taskTitle: task.title,
      assignmentId: subId,
      workerId: uid,
      workerName: store.users[uid].fullName,
      businessId: task.businessId,
      paymentMinor: task.paymentPerTaskMinor,
      evidenceText: cleanText(req.body.evidenceText, 1200),
      evidenceUrl: safeUrl(req.body.evidenceUrl),
      status: 'Submitted',
      idempotencyKey: makeId('sub'),
      createdAt: now,
    };
    store.taskSubmissions.unshift(submission);
    writeStore(store);
    res.status(201).json({ submission });
  });

  app.post('/api/tasks/:id/dispute', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const task = store.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    const dispute = {
      id: makeId('disp'),
      taskId: task.id,
      submissionId: cleanText(req.body.submissionId, 80),
      workerId: uid,
      workerName: store.users[uid].fullName,
      businessId: task.businessId,
      reason: cleanText(req.body.reason, 160),
      details: cleanText(req.body.details, 1000),
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    store.taskDisputes.unshift(dispute);
    writeStore(store);
    res.status(201).json({ dispute });
  });

  // Wallet Withdrawal
  app.post('/api/wallet/withdraw', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const u = store.users[uid];
    const wallet = store.walletAccounts[uid];

    if (!u.isAdult18Plus) {
      res.status(400).json({ error: 'Withdrawals require a verified 18+ account.' });
      return;
    }
    const method = ['bKash', 'Nagad', 'Bank Transfer'].includes(req.body.method)
      ? req.body.method
      : null;
    if (!method) {
      res.status(400).json({ error: 'Select bKash, Nagad, or Bank Transfer.' });
      return;
    }
    const accountLabel = cleanText(req.body.accountLabel, 60);
    if (!accountLabel || accountLabel.length < 6) {
      res.status(400).json({ error: 'Please enter a valid bKash/Nagad number or bank account.' });
      return;
    }
    const amountMinor = Math.round(Number(req.body.amountMinor) || 0);
    const minMinor = store.platformSettings.minWithdrawalMinor || 10000;
    if (amountMinor < minMinor) {
      res.status(400).json({ error: `Minimum withdrawal is ৳${(minMinor / 100).toFixed(2)}.` });
      return;
    }
    if (amountMinor > wallet.availableBalanceMinor) {
      res.status(400).json({
        error: `Insufficient available balance (Available: ৳${(wallet.availableBalanceMinor / 100).toFixed(2)}). Complete verified tasks or creator campaigns to earn BDT.`,
      });
      return;
    }

    const feeMinor =
      method === 'Bank Transfer'
        ? store.platformSettings.bankTransferFlatMinor || 2500
        : Math.round(amountMinor * ((store.platformSettings.bKashFeePercent || 1.5) / 100));
    const netAmountMinor = Math.max(0, amountMinor - feeMinor);
    const now = new Date().toISOString();
    const wdId = makeId('wd');

    wallet.availableBalanceMinor -= amountMinor;
    wallet.pendingBalanceMinor += amountMinor;
    wallet.updatedAt = now;

    const withdrawal = {
      id: wdId,
      uid,
      userName: u.fullName,
      method,
      accountLabel,
      amountMinor,
      feeMinor,
      netAmountMinor,
      currency: 'BDT',
      status: 'Requested',
      idempotencyKey: wdId,
      createdAt: now,
      updatedAt: now,
    };
    const ledgerRow = {
      transactionId: wdId,
      uid,
      amountMinor: -amountMinor,
      currency: 'BDT',
      type: 'Withdrawal',
      referenceId: wdId,
      description: `Withdrawal request via ${method} (${accountLabel})`,
      status: 'Pending',
      idempotencyKey: wdId,
      createdAt: now,
    };

    store.withdrawalRequests.unshift(withdrawal);
    store.financialLedger.unshift(ledgerRow);
    store.notifications.unshift({
      id: makeId('notif'),
      uid,
      type: 'Payment Update',
      title: `Withdrawal Requested: ৳${(amountMinor / 100).toFixed(2)}`,
      body: `Submitted to Finance review for ${method} (${accountLabel}).`,
      isRead: false,
      linkRoute: 'wallet',
      createdAt: now,
    });

    writeStore(store);
    res.status(201).json({ wallet, withdrawal, ledgerRow });
  });

  // Store: Verified Blue Badge (৳99.00)
  app.post('/api/store/purchase-blue-badge', requireFirebaseAuth, (req: AuthRequest, res) => {
    const BLUE_BADGE_PRICE_MINOR = 9900; // ৳99.00
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    if (!Array.isArray(store.storeOrders)) store.storeOrders = [];

    const u = store.users[uid];
    const wallet = store.walletAccounts[uid];
    if (u.isVerifiedBadge) {
      res.status(400).json({ error: 'Blue Verified Badge is already active on your account.' });
      return;
    }

    const method = ['wallet', 'bKash', 'Nagad'].includes(req.body.paymentMethod)
      ? req.body.paymentMethod
      : 'wallet';
    const now = new Date().toISOString();
    const orderId = makeId('ord_badge');

    if (method === 'wallet') {
      if ((wallet.availableBalanceMinor || 0) < BLUE_BADGE_PRICE_MINOR) {
        res.status(400).json({
          error: `Insufficient Wallet balance (need ৳99.00, available ৳${((wallet.availableBalanceMinor || 0) / 100).toFixed(2)}). You can pay directly via bKash or Nagad.`,
        });
        return;
      }
      wallet.availableBalanceMinor -= BLUE_BADGE_PRICE_MINOR;
      wallet.updatedAt = now;
      u.isVerifiedBadge = true;
      u.updatedAt = now;
      if (store.userProfiles[uid]) {
        store.userProfiles[uid].isVerifiedBadge = true;
        store.userProfiles[uid].updatedAt = now;
      }
      store.posts.forEach((p) => {
        if (p.authorId === uid) p.authorVerified = true;
      });

      const order = {
        id: orderId,
        uid,
        userName: u.fullName,
        username: u.username,
        itemId: 'blue_badge',
        itemName: 'Blue Verified Badge',
        amountMinor: BLUE_BADGE_PRICE_MINOR,
        currency: 'BDT',
        paymentMethod: 'EARNIFY Wallet',
        reference: orderId,
        status: 'Completed',
        createdAt: now,
        updatedAt: now,
      };
      store.storeOrders.unshift(order);
      store.financialLedger.unshift({
        transactionId: orderId,
        uid,
        amountMinor: -BLUE_BADGE_PRICE_MINOR,
        currency: 'BDT',
        type: 'Store Purchase',
        referenceId: orderId,
        description: 'Purchased Blue Verified Badge (৳99.00) via EARNIFY Wallet',
        status: 'Verified',
        idempotencyKey: orderId,
        createdAt: now,
        verifiedAt: now,
      });
      store.notifications.unshift({
        id: makeId('notif'),
        uid,
        type: 'Account Update',
        title: 'Blue Verified Badge Activated',
        body: 'Your Blue Verified Badge (৳99.00) is now active on your profile and posts.',
        isRead: false,
        linkRoute: 'profile',
        createdAt: now,
      });
      writeStore(store);
      res.status(201).json({ order, userDoc: u, wallet, activated: true });
      return;
    }

    const senderNumber = cleanText(req.body.senderNumber, 30);
    const trxId = cleanText(req.body.trxId, 60);
    if (senderNumber.length < 6 || trxId.length < 5) {
      res.status(400).json({
        error: 'Please enter a valid sender number and payment Transaction ID (TrxID).',
      });
      return;
    }

    const existingPending = store.storeOrders.find(
      (o) => o.uid === uid && o.itemId === 'blue_badge' && o.status === 'Pending Verification'
    );
    if (existingPending) {
      res.status(400).json({
        error: `You already have a pending Blue Badge order (${existingPending.id}) awaiting verification.`,
      });
      return;
    }

    const order = {
      id: orderId,
      uid,
      userName: u.fullName,
      username: u.username,
      itemId: 'blue_badge',
      itemName: 'Blue Verified Badge',
      amountMinor: BLUE_BADGE_PRICE_MINOR,
      currency: 'BDT',
      paymentMethod: method,
      senderNumber,
      reference: trxId,
      status: 'Pending Verification',
      createdAt: now,
      updatedAt: now,
    };
    store.storeOrders.unshift(order);
    store.notifications.unshift({
      id: makeId('notif'),
      uid,
      type: 'Payment Update',
      title: `Blue Badge Order Submitted (৳99.00)`,
      body: `Submitted ${method} TrxID ${trxId} for Admin verification.`,
      isRead: false,
      linkRoute: 'store',
      createdAt: now,
    });
    writeStore(store);
    res.status(201).json({ order, activated: false });
  });

  const MONETIZATION_CATALOG: Record<
    string,
    {
      id: string;
      nameEn: string;
      nameBn: string;
      priceMinor: number;
      maxReturnMinor: number;
      profitMinor: number;
      rewardPerPostMinor: number;
      totalPostsTarget: number;
    }
  > = {
    mono_50: {
      id: 'mono_50',
      nameEn: 'Starter Monetization (৳50 → ৳75)',
      nameBn: 'স্টার্টার মনিটাইজেশন (৳৫০ → ৳৭৫)',
      priceMinor: 5000,
      maxReturnMinor: 7500,
      profitMinor: 2500,
      rewardPerPostMinor: 1500,
      totalPostsTarget: 5,
    },
    mono_100: {
      id: 'mono_100',
      nameEn: 'Growth Monetization (৳100 → ৳150)',
      nameBn: 'গ্রোথ মনিটাইজেশন (৳১০০ → ৳১৫০)',
      priceMinor: 10000,
      maxReturnMinor: 15000,
      profitMinor: 5000,
      rewardPerPostMinor: 2500,
      totalPostsTarget: 6,
    },
    mono_200: {
      id: 'mono_200',
      nameEn: 'Pro Monetization (৳200 → ৳275)',
      nameBn: 'প্রো মনিটাইজেশন (৳২০০ → ৳২৭৫)',
      priceMinor: 20000,
      maxReturnMinor: 27500,
      profitMinor: 7500,
      rewardPerPostMinor: 2500,
      totalPostsTarget: 11,
    },
  };

  app.get('/api/monetization/packages', (_req, res) => {
    res.json({ packages: Object.values(MONETIZATION_CATALOG) });
  });

  app.post('/api/monetization/purchase', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const pkgId = typeof req.body.packageId === 'string' ? req.body.packageId.trim() : '';
    const pkg = MONETIZATION_CATALOG[pkgId];
    if (!pkg) {
      res.status(400).json({ error: 'Selected monetization package does not exist.' });
      return;
    }

    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    if (!Array.isArray(store.monetizationSubscriptions)) store.monetizationSubscriptions = [];
    if (!Array.isArray(store.monetizationOrders)) store.monetizationOrders = [];

    const existingActive = store.monetizationSubscriptions.find(
      (s) => s.uid === uid && s.status === 'Active' && (s.earnedMinor || 0) < (s.maxReturnMinor || 0)
    );
    if (existingActive) {
      const remaining = ((existingActive.maxReturnMinor - existingActive.earnedMinor) / 100).toFixed(2);
      res.status(400).json({
        error: `You already have an active Monetization package with ৳${remaining} remaining to earn from posts.`,
      });
      return;
    }

    const method = ['wallet', 'bKash', 'Nagad'].includes(req.body.paymentMethod)
      ? req.body.paymentMethod
      : 'wallet';
    const u = store.users[uid];
    const wallet = store.walletAccounts[uid];
    const now = new Date().toISOString();
    const orderId = makeId('ord_mono');

    if (method === 'wallet') {
      if ((wallet.availableBalanceMinor || 0) < pkg.priceMinor) {
        res.status(400).json({
          error: `Insufficient Wallet balance (need ৳${(pkg.priceMinor / 100).toFixed(2)}, available ৳${((wallet.availableBalanceMinor || 0) / 100).toFixed(2)}). You can pay via bKash or Nagad.`,
        });
        return;
      }

      wallet.availableBalanceMinor -= pkg.priceMinor;
      wallet.updatedAt = now;

      const subscription = {
        id: makeId('sub_mono'),
        uid,
        packageId: pkg.id,
        packageName: pkg.nameEn,
        priceMinor: pkg.priceMinor,
        maxReturnMinor: pkg.maxReturnMinor,
        profitMinor: pkg.profitMinor,
        rewardPerPostMinor: pkg.rewardPerPostMinor,
        totalPostsTarget: pkg.totalPostsTarget,
        earnedMinor: 0,
        postsCount: 0,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      };
      store.monetizationSubscriptions.unshift(subscription);

      if (store.creatorProfiles[uid]) {
        store.creatorProfiles[uid].monetizationStatus = 'Approved';
        store.creatorProfiles[uid].updatedAt = now;
      }

      const order = {
        id: orderId,
        uid,
        userName: u.fullName,
        username: u.username,
        packageId: pkg.id,
        packageName: pkg.nameEn,
        amountMinor: pkg.priceMinor,
        maxReturnMinor: pkg.maxReturnMinor,
        paymentMethod: 'EARNIFY Wallet',
        reference: orderId,
        status: 'Completed',
        createdAt: now,
        updatedAt: now,
      };
      store.monetizationOrders.unshift(order);

      store.financialLedger.unshift({
        transactionId: orderId,
        uid,
        amountMinor: -pkg.priceMinor,
        currency: 'BDT',
        type: 'Package Purchase',
        referenceId: orderId,
        description: `Activated ${pkg.nameEn} via EARNIFY Wallet`,
        status: 'Verified',
        idempotencyKey: orderId,
        createdAt: now,
        verifiedAt: now,
      });

      store.notifications.unshift({
        id: makeId('notif'),
        uid,
        type: 'Account Update',
        title: 'Monetization Package Activated',
        body: `${pkg.nameEn} is active! Publish posts to earn up to ৳${(pkg.maxReturnMinor / 100).toFixed(2)}.`,
        isRead: false,
        linkRoute: 'monetization',
        createdAt: now,
      });

      writeStore(store);
      res.status(201).json({ activated: true, order, subscription, wallet });
      return;
    }

    const senderNumber = cleanText(req.body.senderNumber, 30);
    const trxId = cleanText(req.body.trxId, 60);
    if (senderNumber.length < 6 || trxId.length < 5) {
      res.status(400).json({
        error: 'Please enter a valid sender number and Transaction ID (TrxID).',
      });
      return;
    }

    const pendingOrder = store.monetizationOrders.find(
      (o) => o.uid === uid && o.status === 'Pending Verification'
    );
    if (pendingOrder) {
      res.status(400).json({
        error: `You already have a pending Monetization package order (${pendingOrder.id}) awaiting verification.`,
      });
      return;
    }

    const order = {
      id: orderId,
      uid,
      userName: u.fullName,
      username: u.username,
      packageId: pkg.id,
      packageName: pkg.nameEn,
      amountMinor: pkg.priceMinor,
      maxReturnMinor: pkg.maxReturnMinor,
      paymentMethod: method,
      senderNumber,
      reference: trxId,
      status: 'Pending Verification',
      createdAt: now,
      updatedAt: now,
    };
    store.monetizationOrders.unshift(order);
    store.notifications.unshift({
      id: makeId('notif'),
      uid,
      type: 'Payment Update',
      title: 'Monetization Order Submitted',
      body: `Submitted ${method} TrxID ${trxId} for ${pkg.nameEn}.`,
      isRead: false,
      linkRoute: 'monetization',
      createdAt: now,
    });
    writeStore(store);
    res.status(201).json({ activated: false, order });
  });

  // Messages
  app.post('/api/messages/start', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const targetUid = cleanText(req.body.targetUid, 80);
    if (!targetUid || targetUid === uid) {
      res.status(400).json({ error: 'Invalid recipient.' });
      return;
    }
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const target = store.userProfiles[targetUid];
    if (!target) {
      res.status(404).json({ error: 'Recipient not found.' });
      return;
    }
    const pair = [uid, targetUid].sort();
    const convId = `${pair[0]}_${pair[1]}`;
    if (!store.conversations[convId]) {
      store.conversations[convId] = {
        id: convId,
        participantIds: pair,
        participantNames: {
          [uid]: store.users[uid].fullName,
          [targetUid]: target.fullName,
        },
        participantPhotos: {
          [uid]: store.users[uid].photoURL,
          [targetUid]: target.photoURL,
        },
        lastMessage: 'Conversation started',
        lastMessageAt: new Date().toISOString(),
        unreadCounts: { [uid]: 0, [targetUid]: 0 },
        blockedBy: [],
      };
      store.messages[convId] = [];
      writeStore(store);
    }
    res.json({ conversation: store.conversations[convId] });
  });

  app.get('/api/messages/:convId', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const conv = store.conversations[req.params.convId];
    if (!conv || !conv.participantIds.includes(uid)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    if (conv.unreadCounts?.[uid] > 0) {
      conv.unreadCounts[uid] = 0;
      writeStore(store);
    }
    res.json({ messages: store.messages[conv.id] || [] });
  });

  app.post('/api/messages/:convId', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const conv = store.conversations[req.params.convId];
    if (!conv || !conv.participantIds.includes(uid)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    if (conv.blockedBy?.length > 0) {
      res.status(400).json({ error: 'Messaging is disabled on this blocked thread.' });
      return;
    }
    const text = cleanText(req.body.text, 1000);
    const imageUrl = safeUrl(req.body.imageUrl);
    if (!text && !imageUrl) {
      res.status(400).json({ error: 'Message text or image required.' });
      return;
    }
    const now = new Date().toISOString();
    const msg = {
      id: makeId('msg'),
      conversationId: conv.id,
      senderId: uid,
      senderName: store.users[uid].fullName,
      text,
      imageUrl,
      readBy: [uid],
      createdAt: now,
    };
    if (!store.messages[conv.id]) store.messages[conv.id] = [];
    store.messages[conv.id].push(msg);
    const otherId = conv.participantIds.find((id: string) => id !== uid);
    conv.lastMessage = text || 'Shared an image';
    conv.lastMessageAt = now;
    if (otherId) {
      conv.unreadCounts[otherId] = (conv.unreadCounts[otherId] || 0) + 1;
    }
    writeStore(store);
    res.status(201).json({ message: msg });
  });

  app.post('/api/messages/:convId/block', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const conv = store.conversations[req.params.convId];
    if (!conv || !conv.participantIds.includes(uid)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    if (!conv.blockedBy.includes(uid)) conv.blockedBy.push(uid);
    writeStore(store);
    res.json({ conversation: conv });
  });

  // Notifications, Reports, Support, Account Status
  app.post('/api/notifications/read-all', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    store.notifications.forEach((n) => {
      if (n.uid === uid) n.isRead = true;
    });
    writeStore(store);
    res.json({ ok: true });
  });

  app.post('/api/notifications/:id/read', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const n = store.notifications.find((item) => item.id === req.params.id && item.uid === uid);
    if (n) {
      n.isRead = true;
      writeStore(store);
    }
    res.json({ ok: true });
  });

  app.post('/api/reports', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const report = {
      id: makeId('rep'),
      reporterId: uid,
      targetType: cleanText(req.body.targetType, 30) || 'post',
      targetId: cleanText(req.body.targetId, 100),
      reason: cleanText(req.body.reason, 300) || 'Policy review requested',
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    store.reports.unshift(report);
    writeStore(store);
    res.status(201).json({ report });
  });

  app.post('/api/support/tickets', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    const ticket = {
      id: makeId('tkt'),
      uid,
      userEmail: req.firebaseUser!.email || '',
      subject: cleanText(req.body.subject, 140),
      category: cleanText(req.body.category, 40) || 'Task & Dispute',
      message: cleanText(req.body.message, 1500),
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    store.supportTickets.unshift(ticket);
    writeStore(store);
    res.status(201).json({ ticket });
  });

  app.post('/api/account/status', requireFirebaseAuth, (req: AuthRequest, res) => {
    const uid = req.firebaseUser!.uid;
    const store = readStore();
    ensureUserRecords(store, req.firebaseUser!);
    const status = req.body.status === 'deletion_requested' ? 'deletion_requested' : 'deactivated';
    store.users[uid].accountStatus = status;
    store.users[uid].updatedAt = new Date().toISOString();
    if (status === 'deletion_requested') {
      store.supportTickets.unshift({
        id: makeId('del'),
        uid,
        userEmail: req.firebaseUser!.email || '',
        subject: 'Account Deletion Request',
        category: 'Account & Safety',
        message: cleanText(req.body.reason, 500) || 'User requested permanent deletion.',
        status: 'Open',
        createdAt: new Date().toISOString(),
      });
    }
    writeStore(store);
    res.json({ userDoc: store.users[uid] });
  });

  // ==========================================
  // ADMIN PANEL PASSWORD & OPERATIONS ROUTES
  // ==========================================
  app.get('/api/admin/status', (_req, res) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length >= 6);
    const savedAuth = readAdminAuth();
    const configured = envConfigured || Boolean(savedAuth);
    res.json({
      configured,
      needsClaim: !configured,
      envConfigured,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length >= 6);
    const existing = readAdminAuth();
    if (envConfigured || existing) {
      res.status(409).json({ error: 'Admin passcode is already configured. Please sign in.' });
      return;
    }
    const passcode = typeof req.body.passcode === 'string' ? req.body.passcode : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Admin password must be between 8 and 128 characters.' });
      return;
    }
    ensureDataDir();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
    const authFile: AdminAuthFile = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    fs.writeFileSync(ADMIN_AUTH_PATH, JSON.stringify(authFile, null, 2));
    const session = signAdminToken();
    res.status(201).json(session);
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body.passcode === 'string' ? req.body.passcode : '';
    if (!passcode) {
      res.status(400).json({ error: 'Enter the Admin Panel password.' });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE;
    if (envPasscode && envPasscode.length >= 6) {
      if (!verifyPasscodeMatch(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid Admin Panel password.' });
        return;
      }
      res.json(signAdminToken());
      return;
    }
    const saved = readAdminAuth();
    if (!saved) {
      res.status(400).json({ error: 'No Admin password claimed yet. Set your password first.' });
      return;
    }
    const candidateHash = crypto.scryptSync(passcode, saved.salt, 64);
    const storedHash = Buffer.from(saved.hash, 'hex');
    if (candidateHash.length !== storedHash.length || !crypto.timingSafeEqual(candidateHash, storedHash)) {
      res.status(401).json({ error: 'Invalid Admin Panel password.' });
      return;
    }
    res.json(signAdminToken());
  });

  app.get('/api/admin/overview', requireAdminAccess, (_req, res) => {
    const store = readStore();
    res.json({
      users: Object.values(store.users),
      businesses: Object.values(store.businesses),
      reports: store.reports,
      tasks: store.tasks,
      disputes: store.taskDisputes,
      creatorApps: Object.values(store.creatorApplications),
      withdrawals: store.withdrawalRequests,
      storeOrders: store.storeOrders || [],
      monetizationOrders: store.monetizationOrders || [],
      settings: store.platformSettings,
      auditLogs: store.adminAuditLogs.slice(0, 30),
    });
  });

  app.post('/api/admin/users/:uid/status', requireAdminAccess, (req, res) => {
    const store = readStore();
    const u = store.users[req.params.uid];
    if (!u) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const nextStatus = req.body.accountStatus === 'suspended' ? 'suspended' : 'active';
    u.accountStatus = nextStatus;
    u.updatedAt = new Date().toISOString();
    store.adminAuditLogs.unshift({
      id: makeId('audit'),
      action: `user_${nextStatus}`,
      targetId: u.uid,
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    res.json({ user: u });
  });

  app.post('/api/admin/businesses/:id/verify', requireAdminAccess, (req, res) => {
    const store = readStore();
    const biz = store.businesses[req.params.id];
    if (!biz) {
      res.status(404).json({ error: 'Business not found.' });
      return;
    }
    biz.verificationStatus = 'Verified';
    biz.updatedAt = new Date().toISOString();
    store.tasks.forEach((t) => {
      if (t.businessId === biz.id) t.businessVerified = true;
    });
    store.adminAuditLogs.unshift({
      id: makeId('audit'),
      action: 'verify_business',
      targetId: biz.id,
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    res.json({ business: biz });
  });

  app.post('/api/admin/reports/:id/action', requireAdminAccess, (req, res) => {
    const store = readStore();
    const rep = store.reports.find((r) => r.id === req.params.id);
    if (!rep) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    rep.status = 'Action Taken';
    if (rep.targetType === 'post') {
      const post = store.posts.find((p) => p.id === rep.targetId);
      if (post) post.isHidden = true;
    }
    store.adminAuditLogs.unshift({
      id: makeId('audit'),
      action: 'moderate_report',
      targetId: rep.id,
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    res.json({ report: rep });
  });

  app.post('/api/admin/disputes/:id/resolve', requireAdminAccess, (req, res) => {
    const store = readStore();
    const d = store.taskDisputes.find((x) => x.id === req.params.id);
    if (!d) {
      res.status(404).json({ error: 'Dispute not found.' });
      return;
    }
    d.status = req.body.winner === 'business' ? 'Resolved Business' : 'Resolved Worker';
    store.adminAuditLogs.unshift({
      id: makeId('audit'),
      action: `resolve_dispute_${req.body.winner === 'business' ? 'business' : 'worker'}`,
      targetId: d.id,
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    res.json({ dispute: d });
  });

  app.post('/api/admin/creators/:uid/approve', requireAdminAccess, (req, res) => {
    const store = readStore();
    const uid = req.params.uid;
    if (store.creatorApplications[uid]) store.creatorApplications[uid].status = 'Approved';
    if (store.creatorProfiles[uid]) {
      store.creatorProfiles[uid].monetizationStatus = 'Approved';
      store.creatorProfiles[uid].updatedAt = new Date().toISOString();
    }
    if (store.users[uid]) store.users[uid].role = 'creator';
    store.adminAuditLogs.unshift({
      id: makeId('audit'),
      action: 'approve_creator_monetization',
      targetId: uid,
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    res.json({ ok: true });
  });

  app.post('/api/admin/withdrawals/:id/settle', requireAdminAccess, (req, res) => {
    const store = readStore();
    const w = store.withdrawalRequests.find((item) => item.id === req.params.id);
    if (!w) {
      res.status(404).json({ error: 'Withdrawal request not found.' });
      return;
    }
    if (w.status !== 'Requested') {
      res.status(400).json({ error: 'Withdrawal already processed.' });
      return;
    }
    const action = req.body.action === 'reject' ? 'reject' : 'paid';
    const wallet = store.walletAccounts[w.uid];
    const now = new Date().toISOString();

    if (action === 'paid') {
      w.status = 'Paid';
      w.providerReference = `VERIFIED_${Date.now()}`;
      w.updatedAt = now;
      if (wallet) {
        wallet.pendingBalanceMinor = Math.max(0, wallet.pendingBalanceMinor - w.amountMinor);
        wallet.totalWithdrawnMinor += w.amountMinor;
        wallet.updatedAt = now;
      }
      const ledger = store.financialLedger.find((l) => l.referenceId === w.id);
      if (ledger) ledger.status = 'Paid';
    } else {
      w.status = 'Rejected';
      w.updatedAt = now;
      if (wallet) {
        wallet.pendingBalanceMinor = Math.max(0, wallet.pendingBalanceMinor - w.amountMinor);
        wallet.availableBalanceMinor += w.amountMinor;
        wallet.updatedAt = now;
      }
      const ledger = store.financialLedger.find((l) => l.referenceId === w.id);
      if (ledger) ledger.status = 'Reversed';
    }

    store.adminAuditLogs.unshift({
      id: makeId('audit'),
      action: action === 'paid' ? 'mark_withdrawal_paid' : 'reject_withdrawal',
      targetId: w.id,
      createdAt: now,
    });
    writeStore(store);
    res.json({ withdrawal: w });
  });

  app.post('/api/admin/store-orders/:id/review', requireAdminAccess, (req, res) => {
    const store = readStore();
    if (!Array.isArray(store.storeOrders)) store.storeOrders = [];
    const order = store.storeOrders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Store order not found.' });
      return;
    }
    if (order.status !== 'Pending Verification') {
      res.status(400).json({ error: 'Store order already processed.' });
      return;
    }
    const action = req.body.action === 'reject' ? 'reject' : 'approve';
    const now = new Date().toISOString();

    if (action === 'approve') {
      order.status = 'Completed';
      order.updatedAt = now;
      if (store.users[order.uid]) {
        store.users[order.uid].isVerifiedBadge = true;
        store.users[order.uid].updatedAt = now;
      }
      if (store.userProfiles[order.uid]) {
        store.userProfiles[order.uid].isVerifiedBadge = true;
        store.userProfiles[order.uid].updatedAt = now;
      }
      store.posts.forEach((p) => {
        if (p.authorId === order.uid) p.authorVerified = true;
      });
      store.notifications.unshift({
        id: makeId('notif'),
        uid: order.uid,
        type: 'Account Update',
        title: 'Blue Verified Badge Approved',
        body: 'Your ৳99.00 Blue Badge payment was verified and activated.',
        isRead: false,
        linkRoute: 'profile',
        createdAt: now,
      });
    } else {
      order.status = 'Rejected';
      order.updatedAt = now;
      store.notifications.unshift({
        id: makeId('notif'),
        uid: order.uid,
        type: 'Payment Update',
        title: 'Blue Badge Order Rejected',
        body: 'We could not verify your payment TrxID. Contact support if needed.',
        isRead: false,
        linkRoute: 'store',
        createdAt: now,
      });
    }

    store.adminAuditLogs.unshift({
      id: makeId('audit'),
      action: action === 'approve' ? 'approve_blue_badge_order' : 'reject_blue_badge_order',
      targetId: order.id,
      createdAt: now,
    });
    writeStore(store);
    res.json({ order });
  });

  app.post('/api/admin/monetization-orders/:id/review', requireAdminAccess, (req, res) => {
    const store = readStore();
    if (!Array.isArray(store.monetizationOrders)) store.monetizationOrders = [];
    if (!Array.isArray(store.monetizationSubscriptions)) store.monetizationSubscriptions = [];
    const order = store.monetizationOrders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Monetization order not found.' });
      return;
    }
    if (order.status !== 'Pending Verification') {
      res.status(400).json({ error: 'Monetization order already processed.' });
      return;
    }
    const action = req.body.action === 'reject' ? 'reject' : 'approve';
    const now = new Date().toISOString();

    if (action === 'approve') {
      const pkg = MONETIZATION_CATALOG[order.packageId];
      if (!pkg) {
        res.status(400).json({ error: 'Unknown monetization package on order.' });
        return;
      }
      order.status = 'Completed';
      order.updatedAt = now;
      const subscription = {
        id: makeId('sub_mono'),
        uid: order.uid,
        packageId: pkg.id,
        packageName: pkg.nameEn,
        priceMinor: pkg.priceMinor,
        maxReturnMinor: pkg.maxReturnMinor,
        profitMinor: pkg.profitMinor,
        rewardPerPostMinor: pkg.rewardPerPostMinor,
        totalPostsTarget: pkg.totalPostsTarget,
        earnedMinor: 0,
        postsCount: 0,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      };
      store.monetizationSubscriptions.unshift(subscription);
      if (store.creatorProfiles[order.uid]) {
        store.creatorProfiles[order.uid].monetizationStatus = 'Approved';
        store.creatorProfiles[order.uid].updatedAt = now;
      }
      store.notifications.unshift({
        id: makeId('notif'),
        uid: order.uid,
        type: 'Account Update',
        title: 'Monetization Package Approved',
        body: `Your ${pkg.nameEn} package is now active. Publish posts to earn up to ৳${(pkg.maxReturnMinor / 100).toFixed(2)}.`,
        isRead: false,
        linkRoute: 'monetization',
        createdAt: now,
      });
    } else {
      order.status = 'Rejected';
      order.updatedAt = now;
      store.notifications.unshift({
        id: makeId('notif'),
        uid: order.uid,
        type: 'Payment Update',
        title: 'Monetization Order Rejected',
        body: 'We could not verify your payment TrxID. Contact support if needed.',
        isRead: false,
        linkRoute: 'packages',
        createdAt: now,
      });
    }

    store.adminAuditLogs.unshift({
      id: makeId('audit'),
      action: action === 'approve' ? 'approve_monetization_order' : 'reject_monetization_order',
      targetId: order.id,
      createdAt: now,
    });
    writeStore(store);
    res.json({ order });
  });

  app.post('/api/admin/settings', requireAdminAccess, (req, res) => {
    const store = readStore();
    store.platformSettings = {
      ...store.platformSettings,
      taskServiceFeePercent: Number(req.body.taskServiceFeePercent) || 10,
      minWithdrawalMinor: Number(req.body.minWithdrawalMinor) || 10000,
      updatedAt: new Date().toISOString(),
    };
    store.adminAuditLogs.unshift({
      id: makeId('audit'),
      action: 'update_platform_settings',
      targetId: 'global',
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    res.json({ settings: store.platformSettings });
  });

  // Vite integration in dev vs static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EARNIFY full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EARNIFY server:', err);
  process.exit(1);
});
