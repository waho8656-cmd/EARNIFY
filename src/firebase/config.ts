import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  GoogleAuthProvider,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyC01CXjDGVN0ph7dkNXEFTNFLvh7IaHQAI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'earnging-dbefb.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'earnging-dbefb',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'earnging-dbefb.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '89249192924',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:89249192924:web:1cecd504deb1c0b9de4d19',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-9M1PH6NK9F',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

export const db = (() => {
  try {
    return initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch {
    return getFirestore(app);
  }
})();

export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence error in restricted environments
});

export async function testFirestoreConnection(): Promise<{
  connected: boolean;
  permissionIssue?: boolean;
  error?: string;
}> {
  try {
    await getDocFromServer(doc(db, 'platformSettings', 'global'));
    return { connected: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes('Missing or insufficient permissions') ||
      message.includes('permission-denied')
    ) {
      return { connected: true, permissionIssue: true, error: message };
    }
    if (message.includes('the client is offline') || message.includes('unavailable')) {
      return { connected: false, permissionIssue: true, error: message };
    }
    return { connected: true };
  }
}
