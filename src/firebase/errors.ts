import { auth } from './config';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export const FIRESTORE_NOTICE_EVENT = 'earnify:firestore-notice';

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  rethrow = false
): FirestoreErrorInfo {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: rawMessage,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };

  const isRulesOrOffline =
    rawMessage.includes('Missing or insufficient permissions') ||
    rawMessage.includes('permission-denied') ||
    rawMessage.includes('the client is offline') ||
    rawMessage.includes('unavailable');

  if (isRulesOrOffline) {
    console.warn('Firestore notice:', errInfo.path, rawMessage);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(FIRESTORE_NOTICE_EVENT, {
          detail:
            'Publish firestore.rules in Firebase Console for earnging-dbefb to enable database reads and writes.',
        })
      );
    }
  } else {
    console.warn('Firestore operation warning:', JSON.stringify(errInfo));
  }

  if (rethrow) {
    throw new Error(JSON.stringify(errInfo));
  }
  return errInfo;
}
