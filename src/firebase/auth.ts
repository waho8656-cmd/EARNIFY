import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  runTransaction,
} from 'firebase/firestore';
import { auth, db, googleProvider } from './config';
import { handleFirestoreError, OperationType } from './errors';
import { apiRequest } from '../services/api';
import { calculateAgeFromDOB, sanitizeText } from '../utils/format';
import type { Language, UserDocument, WalletAccount } from '../types';

export interface RegisterPayload {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  dateOfBirth: string;
  country: string;
  acceptedTerms: boolean;
  referralCodeUsed?: string;
  language?: Language;
}

const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;
const BOOTSTRAP_ADMIN_EMAIL = 'rahmangxhd@gmail.com';

export function normalizeUsername(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24);
}

export async function isUsernameAvailable(username: string): Promise<boolean | null> {
  const clean = normalizeUsername(username);
  if (!USERNAME_REGEX.test(clean)) return false;
  try {
    const snap = await getDoc(doc(db, 'usernames', clean));
    return !snap.exists();
  } catch {
    // Offline or rules not deployed yet: defer uniqueness check to registration transaction
    return null;
  }
}

function makeReferralCode(username: string, uid: string): string {
  const prefix = username.slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, 'E');
  const suffix = uid.slice(0, 4).toUpperCase();
  return `ERN-${prefix}${suffix}`;
}

export async function initializeUserRecords(
  firebaseUser: User,
  details: {
    fullName: string;
    username: string;
    dateOfBirth: string;
    country: string;
    language: Language;
    referralCodeUsed?: string;
  }
): Promise<UserDocument> {
  const cleanUsername = normalizeUsername(details.username) || `user_${firebaseUser.uid.slice(0, 6)}`;
  const age = calculateAgeFromDOB(details.dateOfBirth);
  const isAdult18Plus = details.dateOfBirth ? age >= 18 : false;
  const isBootstrapAdmin =
    firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && firebaseUser.emailVerified;

  const userDoc: UserDocument = {
    uid: firebaseUser.uid,
    fullName: sanitizeText(details.fullName, 80) || firebaseUser.displayName || 'EARNIFY Member',
    username: cleanUsername,
    email: firebaseUser.email || '',
    photoURL: '/assets/aistudio/images__1__eafe3a32.jpeg',
    role: isBootstrapAdmin ? 'admin' : 'user',
    accountStatus: 'active',
    emailVerified: firebaseUser.emailVerified,
    isVerifiedBadge: false,
    isAdult18Plus,
    dateOfBirth: details.dateOfBirth || '',
    country: sanitizeText(details.country, 64) || 'Bangladesh',
    language: details.language || 'en',
    level: 'Starter',
    referralCode: makeReferralCode(cleanUsername, firebaseUser.uid),
    referredBy: details.referralCodeUsed ? sanitizeText(details.referralCodeUsed, 32) : '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const walletDoc: WalletAccount = {
    uid: firebaseUser.uid,
    currency: 'BDT',
    availableBalanceMinor: 0,
    pendingBalanceMinor: 0,
    totalEarnedMinor: 0,
    totalWithdrawnMinor: 0,
    taskEarningsMinor: 0,
    creatorEarningsMinor: 0,
    campaignEarningsMinor: 0,
    referralEarningsMinor: 0,
    updatedAt: serverTimestamp(),
  };

  try {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const existing = await getDoc(userRef);
    if (existing.exists()) {
      return existing.data() as UserDocument;
    }

    await runTransaction(db, async (tx) => {
      const unameRef = doc(db, 'usernames', cleanUsername);
      const unameSnap = await tx.get(unameRef);
      const finalUsername = unameSnap.exists()
        ? `${cleanUsername.slice(0, 16)}_${firebaseUser.uid.slice(0, 5)}`
        : cleanUsername;

      userDoc.username = finalUsername;
      userDoc.referralCode = makeReferralCode(finalUsername, firebaseUser.uid);

      tx.set(doc(db, 'usernames', finalUsername), {
        uid: firebaseUser.uid,
        username: finalUsername,
        createdAt: serverTimestamp(),
      });
      tx.set(userRef, userDoc);
      tx.set(doc(db, 'userProfiles', firebaseUser.uid), {
        uid: firebaseUser.uid,
        fullName: userDoc.fullName,
        username: finalUsername,
        photoURL: userDoc.photoURL,
        bio: '',
        skills: [],
        district: 'Dhaka',
        role: userDoc.role,
        isVerifiedBadge: false,
        followersCount: 0,
        followingCount: 0,
        postsCount: 0,
        completedTasksCount: 0,
        level: 'Starter',
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, 'walletAccounts', firebaseUser.uid), walletDoc);
      tx.set(doc(db, 'creatorProfiles', firebaseUser.uid), {
        uid: firebaseUser.uid,
        displayName: userDoc.fullName,
        niche: 'Digital Creator',
        monetizationStatus: 'Not Applied',
        originalPostsCount: 0,
        followersCount: 0,
        eligibleRevenueMinor: 0,
        policyCompliant: true,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
  }

  // Also hydrate/sync with Express backend store so all buttons work immediately
  try {
    await apiRequest('/api/profile/update', {
      method: 'POST',
      requireAuth: true,
      body: {
        fullName: userDoc.fullName,
        language: userDoc.language,
      },
    });
  } catch {
    // Non-fatal fallback; refreshState will also call /api/me/state
  }

  return userDoc;
}

export async function registerWithEmail(payload: RegisterPayload): Promise<User> {
  if (!payload.acceptedTerms) {
    throw new Error('You must accept the EARNIFY Terms of Service and Earnings Policy.');
  }
  if (!payload.fullName.trim() || payload.fullName.trim().length < 2) {
    throw new Error('Please enter your full name.');
  }
  const cleanUsername = normalizeUsername(payload.username);
  if (!USERNAME_REGEX.test(cleanUsername)) {
    throw new Error('Username must be 3–24 characters using lowercase letters, numbers, or underscores.');
  }
  if (payload.password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  if (payload.password !== payload.confirmPassword) {
    throw new Error('Passwords do not match.');
  }
  if (!payload.dateOfBirth) {
    throw new Error('Please provide your date of birth.');
  }
  const age = calculateAgeFromDOB(payload.dateOfBirth);
  if (age < 13) {
    throw new Error('You must be at least 13 years old to join EARNIFY social features.');
  }

  const available = await isUsernameAvailable(cleanUsername);
  if (available === false) {
    throw new Error('This username is already taken. Please choose another.');
  }

  const cred = await createUserWithEmailAndPassword(auth, payload.email.trim(), payload.password);
  await updateProfile(cred.user, {
    displayName: sanitizeText(payload.fullName, 80),
  });
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Email verification rate limit or provider config fallback
  }

  await initializeUserRecords(cred.user, {
    fullName: payload.fullName,
    username: cleanUsername,
    dateOfBirth: payload.dateOfBirth,
    country: payload.country || 'Bangladesh',
    language: payload.language || 'en',
    referralCodeUsed: payload.referralCodeUsed,
  });

  return cred.user;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function loginWithGoogle(language: Language = 'en'): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  const suggestedUsername = normalizeUsername(
    cred.user.email?.split('@')[0] || cred.user.displayName || `member_${cred.user.uid.slice(0, 6)}`
  );
  await initializeUserRecords(cred.user, {
    fullName: cred.user.displayName || 'EARNIFY Member',
    username: suggestedUsername,
    dateOfBirth: '',
    country: 'Bangladesh',
    language,
  });
  return cred.user;
}

export async function resetPassword(email: string): Promise<void> {
  if (!email.trim()) {
    throw new Error('Enter your account email address first.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('No active signed-in account.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function requestAccountDeactivation(uid: string): Promise<void> {
  await apiRequest('/api/account/status', {
    method: 'POST',
    requireAuth: true,
    body: { status: 'deactivated' },
  });
  updateDoc(doc(db, 'users', uid), {
    accountStatus: 'deactivated',
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function requestAccountDeletion(uid: string, reason: string): Promise<void> {
  const cleanReason = sanitizeText(reason || 'User requested permanent account deletion.', 500);
  await apiRequest('/api/account/status', {
    method: 'POST',
    requireAuth: true,
    body: { status: 'deletion_requested', reason: cleanReason },
  });
  updateDoc(doc(db, 'users', uid), {
    accountStatus: 'deletion_requested',
    updatedAt: serverTimestamp(),
  }).catch(() => {});
  setDoc(doc(db, 'supportTickets', `del_${uid}_${Date.now()}`), {
    uid,
    userEmail: auth.currentUser?.email || '',
    subject: 'Account Deletion Request',
    category: 'Account & Safety',
    message: cleanReason,
    status: 'Open',
    createdAt: serverTimestamp(),
  }).catch(() => {});
}
